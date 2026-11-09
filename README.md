# Cold Room Optimizer

Create a modern engineering web application for refrigeration cycle simulation and energy optimization of a cold room system.

The application should simulate a vapor-compression refrigeration cycle and allow users to:

- choose refrigerants

- set evaporation temperature

- set condensation temperature

- set superheating and subcooling values

- analyze refrigeration performance

The dashboard must calculate and display:

- COP (Coefficient of Performance)

- compressor power

- refrigeration capacity

- condenser heat rejection

- estimated energy consumption

- simplified energy balance

The application should include:

- interactive scientific charts

- COP vs condensation temperature analysis

- COP vs evaporation temperature analysis

- refrigeration cycle visualization

- engineering dashboard UI

- responsive modern design

Add a recommendation engine that automatically suggests ways to improve energy efficiency based on operating conditions.

Example recommendations:

- reduce condensation temperature

- increase evaporation temperature

- choose a more efficient refrigerant

Add support for uploading refrigerant datasets in CSV, XLSX, or JSON format.

Uploaded datasets may contain:

- pressure values

- enthalpy values

- entropy values

- latent heat values

- density

- thermodynamic properties

The system should automatically parse uploaded refrigerant data and use it for calculations and chart updates.

By default, the app should use a built-in mock refrigerant dataset with realistic engineering values.

Include:

- export to PDF

- export results to CSV

- downloadable simulation report

- dark/light mode

- scientific and professional UI styling

The application should feel like a real industrial thermodynamic analysis platform used by engineering students and researchers.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://refrigereantcomparisonzoubayrmasseoud.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f56d9b2e-e279-4fc1-8a65-0cb22040d107).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
