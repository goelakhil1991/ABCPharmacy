# ABC Pharmacy

Medicine inventory and sales application using an ASP.NET Core Web API, JSON files, and a React frontend.

## Requirements

- .NET 10 SDK
- Node.js and npm

## Run locally

Start the API from the repository root:

```sh
dotnet run --project Pharmacy.API/Pharmacy.API.csproj --launch-profile http
```

In another terminal, install the frontend dependencies once and start Vite:

```sh
cd Pharmacy.Web
npm install
npm run dev
```

Open the local URL printed by Vite. Its `/api` proxy forwards requests to the API at `http://localhost:5062`.

Medicine and sales records are stored in `Pharmacy.API/Data/medicines.json` and `Pharmacy.API/Data/sales.json`. Notes are saved but not shown in the medicine grid.
