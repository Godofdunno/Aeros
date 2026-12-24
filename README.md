# Aeros

Check the weather and air quality together. Search for a city, see when rain is likely, or compare conditions in two places side by side.

**[Open Aeros](https://godofdunno.github.io/Aeros/)** · [Run locally](#run-locally)

[![Aeros showing Haldwani weather, US AQI, hourly temperatures and a five-day forecast](./preview.png)](https://godofdunno.github.io/Aeros/)

## Try it

1. Search for a city or choose a quick pick. **My Location** asks for browser permission.
2. Select **Compare** and search for a second city.
3. Switch between °C and °F or toggle the theme. Aeros remembers recent searches and your preferred unit in this browser.

| View | What you can check |
| --- | --- |
| Current conditions | Temperature, feels-like temperature, wind, pressure and humidity |
| Forecast | Hourly temperatures and rain chances for the next 12 hours, plus a five-day outlook |
| Air quality | US AQI, PM2.5, PM10, nitrogen dioxide and ozone |
| Daylight | Local sunrise and sunset times |

## Run locally

Serve the repository folder with Python 3. No build step or API key is required.

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

Open [localhost:8000](http://localhost:8000). Use localhost or HTTPS for browser location access. The app loads Tailwind CSS and web fonts online.

## Data sources

Aeros uses Open-Meteo for [city search](https://open-meteo.com/en/docs/geocoding-api), [weather](https://open-meteo.com/en/docs) and [air quality](https://open-meteo.com/en/docs/air-quality-api). If live requests fail, a banner identifies sample Haldwani readings. An unknown city returns a search error.
