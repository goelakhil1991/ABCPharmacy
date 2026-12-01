namespace Pharmacy.API.Models;

public sealed record Medicine(
    Guid Id,
    string FullName,
    string Notes,
    DateOnly ExpiryDate,
    int Quantity,
    decimal Price,
    string Brand);

public sealed record CreateMedicineRequest(
    string FullName,
    string? Notes,
    DateOnly ExpiryDate,
    int Quantity,
    decimal Price,
    string Brand);
