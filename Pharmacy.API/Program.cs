using Pharmacy.API.Models;
using Pharmacy.API.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddSingleton<JsonPharmacyStore>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapGet("/api/medicines", async (
    string? search,
    JsonPharmacyStore store,
    CancellationToken cancellationToken) =>
{
    var medicines = await store.GetMedicinesAsync(search, cancellationToken);
    return Results.Ok(medicines);
});

app.MapPost("/api/medicines", async (
    CreateMedicineRequest request,
    JsonPharmacyStore store,
    CancellationToken cancellationToken) =>
{
    if (string.IsNullOrWhiteSpace(request.FullName))
    {
        return Results.BadRequest(new { error = "Full name is required." });
    }

    if (string.IsNullOrWhiteSpace(request.Brand))
    {
        return Results.BadRequest(new { error = "Brand is required." });
    }

    if (request.ExpiryDate == default)
    {
        return Results.BadRequest(new { error = "Expiry date is required." });
    }

    if (request.Quantity < 0)
    {
        return Results.BadRequest(new { error = "Quantity cannot be negative." });
    }

    if (request.Price < 0)
    {
        return Results.BadRequest(new { error = "Price cannot be negative." });
    }

    var medicine = await store.AddMedicineAsync(request, cancellationToken);
    return Results.Created($"/api/medicines/{medicine.Id}", medicine);
});

app.MapGet("/api/sales", async (
    JsonPharmacyStore store,
    CancellationToken cancellationToken) =>
{
    var sales = await store.GetSalesAsync(cancellationToken);
    return Results.Ok(sales);
});

app.MapPost("/api/sales", async (
    CreateSaleRequest request,
    JsonPharmacyStore store,
    CancellationToken cancellationToken) =>
{
    if (request.Quantity <= 0)
    {
        return Results.BadRequest(new { error = "Sale quantity must be greater than zero." });
    }

    try
    {
        var sale = await store.RecordSaleAsync(request, cancellationToken);
        return Results.Created($"/api/sales/{sale.Id}", sale);
    }
    catch (KeyNotFoundException exception)
    {
        return Results.NotFound(new { error = exception.Message });
    }
    catch (InvalidOperationException exception)
    {
        return Results.Conflict(new { error = exception.Message });
    }
});

app.Run();
