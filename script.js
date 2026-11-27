const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const message = document.getElementById("message");

let weatherData = null;
let currentUnit = "C";

const weatherTypes = {
    0: ["Clear Sky", "☀️"],
    1: ["Mainly Clear", "🌤️"],
    2: ["Partly Cloudy", "⛅"],
    3: ["Cloudy", "☁️"],
    45: ["Foggy", "🌫️"],
    48: ["Rime Fog", "🌫️"],
    51: ["Light Drizzle", "🌦️"],
    53: ["Drizzle", "🌦️"],
    55: ["Heavy Drizzle", "🌧️"],
    61: ["Light Rain", "🌦️"],
    63: ["Moderate Rain", "🌧️"],
    65: ["Heavy Rain", "🌧️"],
    71: ["Light Snow", "🌨️"],
    73: ["Snow", "❄️"],
    75: ["Heavy Snow", "❄️"],
    80: ["Rain Showers", "🌦️"],
    81: ["Rain Showers", "🌧️"],
    82: ["Heavy Showers", "⛈️"],
    95: ["Thunderstorm", "⛈️"],
    96: ["Thunderstorm", "⛈️"],
    99: ["Heavy Thunderstorm", "⛈️"]
};

function getWeather(code, isDay = 1) {
    const result = weatherTypes[code] || ["Unknown", "🌤️"];

    if (code === 0 && !isDay) {
        return ["Clear Night", "🌙"];
    }

    return result;
}

// Convert temperature
function convertTemp(temp) {
    if (currentUnit === "F") {
        return (temp * 9 / 5 + 32).toFixed(1) + "°F";
    }

    return temp.toFixed(1) + "°C";
}

// Format time
function formatTime(value) {
    if (!value) return "--";

    return new Date(value).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Show message
function showMessage(text) {
    message.textContent = text;
}

// Search city
async function searchCity(city) {

    if (!city.trim()) {
        showMessage("Please enter a city name.");
        return;
    }

    try {
        showMessage("Searching city...");

        const url =
            "https://geocoding-api.open-meteo.com/v1/search?name=" +
            encodeURIComponent(city) +
            "&count=1&language=en&format=json";

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("City search failed.");
        }

        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error("City not found. Try another name.");
        }

        const place = data.results[0];

        await getWeatherData(
            place.latitude,
            place.longitude,
            place.name,
            place.country
        );

    } catch (error) {
        showMessage(error.message);
    }
}

// Get weather data
async function getWeatherData(lat, lon, city, country) {

    try {
        showMessage("Getting weather information...");

        const params = new URLSearchParams({
            latitude: lat,
            longitude: lon,
            current: [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "is_day",
                "precipitation",
                "weather_code",
                "pressure_msl",
                "wind_speed_10m"
            ].join(","),
            hourly: [
                "temperature_2m",
                "weather_code",
                "precipitation_probability"
            ].join(","),
            daily: [
                "weather_code",
                "temperature_2m_max",
                "temperature_2m_min",
                "sunrise",
                "sunset",
                "uv_index_max"
            ].join(","),
            timezone: "auto",
            forecast_days: 7
        });

        const url =
            `https://api.open-meteo.com/v1/forecast?${params}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather data unavailable.");
        }

        const data = await response.json();

        weatherData = {
            data,
            city,
            country
        };

        showMessage("");
        displayWeather();

    } catch (error) {
        showMessage(error.message);
    }
}

// Display weather
function displayWeather() {

    if (!weatherData) return;

    const { data, city, country } = weatherData;

    const current = data.current;
    const daily = data.daily;

    const weather = getWeather(
        current.weather_code,
        current.is_day
    );

    document.getElementById("cityName").textContent =
        city + ", " + country;

    document.getElementById("date").textContent =
        new Date(current.time).toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("temperature").textContent =
        convertTemp(current.temperature_2m);

    document.getElementById("weatherIcon").textContent =
        weather[1];

    document.getElementById("weatherDescription").textContent =
        weather[0];

    document.getElementById("feelsLike").textContent =
        "Feels like " + convertTemp(current.apparent_temperature);

    document.getElementById("humidity").textContent =
        current.relative_humidity_2m + "%";

    document.getElementById("wind").textContent =
        current.wind_speed_10m + " km/h";

    document.getElementById("pressure").textContent =
        current.pressure_msl + " hPa";

    document.getElementById("uv").textContent =
        daily.uv_index_max[0];

    document.getElementById("sunrise").textContent =
        formatTime(daily.sunrise[0]);

    document.getElementById("sunset").textContent =
        formatTime(daily.sunset[0]);

    displayHourly(data);
    displayWeekly(daily);
}

// Hourly forecast
function displayHourly(data) {

    const container =
        document.getElementById("hourlyForecast");

    const hourly = data.hourly;

    const currentHour = new Date(data.current.time)
        .getTime();

    let startIndex = hourly.time.findIndex(time =>
        new Date(time).getTime() >= currentHour
    );

    if (startIndex === -1) startIndex = 0;

    const hours = hourly.time.slice(
        startIndex,
        startIndex + 8
    );

    container.innerHTML = "";

    hours.forEach((time, index) => {

        const i = startIndex + index;

        const weather = getWeather(
            hourly.weather_code[i]
        );

        const timeLabel = index === 0
            ? "Now"
            : new Date(time).toLocaleTimeString("en-IN", {
                hour: "numeric",
                hour12: true
            });

        const card = document.createElement("div");
        card.className = "hour-card";

        card.innerHTML = `
            <p>${timeLabel}</p>
            <span>${weather[1]}</span>
            <h3>${convertTemp(hourly.temperature_2m[i])}</h3>
            <p>Rain: ${
                hourly.precipitation_probability[i] ?? "--"
            }%</p>
        `;

        container.appendChild(card);
    });
}

// Weekly forecast
function displayWeekly(daily) {

    const container =
        document.getElementById("weeklyForecast");

    container.innerHTML = "";

    daily.time.forEach((date, index) => {

        const weather = getWeather(
            daily.weather_code[index]
        );

        const day = index === 0
            ? "Today"
            : new Date(date + "T12:00:00").toLocaleDateString(
                "en-IN",
                { weekday: "long" }
            );

        const card = document.createElement("div");
        card.className = "day-card";

        card.innerHTML = `
            <p>${day}</p>
            <span>${weather[1]}</span>
            <p>${convertTemp(daily.temperature_2m_min[index])}
               / ${convertTemp(daily.temperature_2m_max[index])}</p>
            <p>${weather[0]}</p>
        `;

        container.appendChild(card);
    });
}

// Celsius button
document.getElementById("celsiusBtn")
    .addEventListener("click", () => {

        currentUnit = "C";

        document.getElementById("celsiusBtn")
            .classList.add("active");

        document.getElementById("fahrenheitBtn")
            .classList.remove("active");

        displayWeather();
    });

// Fahrenheit button
document.getElementById("fahrenheitBtn")
    .addEventListener("click", () => {

        currentUnit = "F";

        document.getElementById("fahrenheitBtn")
            .classList.add("active");

        document.getElementById("celsiusBtn")
            .classList.remove("active");

        displayWeather();
    });

// Search button
searchBtn.addEventListener("click", () => {
    searchCity(cityInput.value);
});

// Enter key search
cityInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        searchCity(cityInput.value);
    }
});

// Current location
locationBtn.addEventListener("click", () => {

    if (!navigator.geolocation) {
        showMessage("Location is not supported.");
        return;
    }

    showMessage("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
        async position => {

            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            await getWeatherData(
                lat,
                lon,
                "Your Location",
                "Current Area"
            );
        },

        () => {
            showMessage(
                "Location permission denied or unavailable."
            );
        }
    );
});

// Default city
searchCity("Patna");