using System.Text.Json;
using Pharmacy.API.Models;

namespace Pharmacy.API.Services;

public sealed class JsonPharmacyStore
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true
    };

    private readonly SemaphoreSlim _fileLock = new(1, 1);
    private readonly string _medicinesPath;
    private readonly string _salesPath;

    public JsonPharmacyStore(IWebHostEnvironment environment)
    {
        var dataDirectory = Path.Combine(environment.ContentRootPath, "Data");
        Directory.CreateDirectory(dataDirectory);
        _medicinesPath = Path.Combine(dataDirectory, "medicines.json");
        _salesPath = Path.Combine(dataDirectory, "sales.json");
    }

    public async Task<IReadOnlyList<Medicine>> GetMedicinesAsync(
        string? search,
        CancellationToken cancellationToken)
    {
        await _fileLock.WaitAsync(cancellationToken);
        try
        {
            var medicines = await ReadAsync<Medicine>(_medicinesPath, cancellationToken);
            var query = string.IsNullOrWhiteSpace(search)
                ? medicines
                : medicines
                    .Where(medicine => medicine.FullName.Contains(
                        search.Trim(),
                        StringComparison.OrdinalIgnoreCase))
                    .ToList();

            return query
                .OrderBy(medicine => medicine.FullName, StringComparer.OrdinalIgnoreCase)
                .ToArray();
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<Medicine> AddMedicineAsync(
        CreateMedicineRequest request,
        CancellationToken cancellationToken)
    {
        await _fileLock.WaitAsync(cancellationToken);
        try
        {
            var medicines = await ReadAsync<Medicine>(_medicinesPath, cancellationToken);
            var medicine = new Medicine(
                Guid.NewGuid(),
                request.FullName.Trim(),
                request.Notes?.Trim() ?? string.Empty,
                request.ExpiryDate,
                request.Quantity,
                request.Price,
                request.Brand.Trim());

            medicines.Add(medicine);
            await WriteAsync(_medicinesPath, medicines, cancellationToken);
            return medicine;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<IReadOnlyList<Sale>> GetSalesAsync(CancellationToken cancellationToken)
    {
        await _fileLock.WaitAsync(cancellationToken);
        try
        {
            var sales = await ReadAsync<Sale>(_salesPath, cancellationToken);
            return sales.OrderByDescending(sale => sale.SoldAt).ToArray();
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<Sale> RecordSaleAsync(
        CreateSaleRequest request,
        CancellationToken cancellationToken)
    {
        await _fileLock.WaitAsync(cancellationToken);
        try
        {
            var medicines = await ReadAsync<Medicine>(_medicinesPath, cancellationToken);
            var medicineIndex = medicines.FindIndex(medicine => medicine.Id == request.MedicineId);
            if (medicineIndex < 0)
            {
                throw new KeyNotFoundException("Medicine was not found.");
            }

            var medicine = medicines[medicineIndex];
            if (medicine.Quantity < request.Quantity)
            {
                throw new InvalidOperationException("Sale quantity exceeds available stock.");
            }

            var sale = new Sale(
                Guid.NewGuid(),
                medicine.Id,
                medicine.FullName,
                request.Quantity,
                medicine.Price,
                medicine.Price * request.Quantity,
                DateTimeOffset.UtcNow);

            medicines[medicineIndex] = medicine with { Quantity = medicine.Quantity - request.Quantity };
            var sales = await ReadAsync<Sale>(_salesPath, cancellationToken);
            sales.Add(sale);

            await WriteAsync(_medicinesPath, medicines, cancellationToken);
            await WriteAsync(_salesPath, sales, cancellationToken);
            return sale;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    private static async Task<List<T>> ReadAsync<T>(
        string path,
        CancellationToken cancellationToken)
    {
        if (!File.Exists(path))
        {
            return [];
        }

        var json = await File.ReadAllTextAsync(path, cancellationToken);
        return JsonSerializer.Deserialize<List<T>>(json, JsonOptions) ?? [];
    }

    private static async Task WriteAsync<T>(
        string path,
        List<T> values,
        CancellationToken cancellationToken)
    {
        var json = JsonSerializer.Serialize(values, JsonOptions);
        await File.WriteAllTextAsync(path, json, cancellationToken);
    }
}
