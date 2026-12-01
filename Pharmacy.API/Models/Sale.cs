namespace Pharmacy.API.Models;

public sealed record Sale(
    Guid Id,
    Guid MedicineId,
    string MedicineName,
    int Quantity,
    decimal UnitPrice,
    decimal TotalPrice,
    DateTimeOffset SoldAt);

public sealed record CreateSaleRequest(Guid MedicineId, int Quantity);
