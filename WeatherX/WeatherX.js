// ==============================
// CONFIGURAÇÕES
// ==============================

const GEOCODING_API =
    "https://geocoding-api.open-meteo.com/v1/search";

const WEATHER_API =
    "https://api.open-meteo.com/v1/forecast";


// ==============================
// ELEMENTOS DO HTML
// ==============================

const searchForm = document.querySelector("#search-form");
const inputCity = document.querySelector("#input-city");
const searchButton = document.querySelector("#btn-search");

const statusMessage = document.querySelector("#status-message");
const weatherResult = document.querySelector("#weather-result");
const forecastContainer = document.querySelector("#forecast");

let isLoading = false;


// ==============================
// CONDIÇÕES METEOROLÓGICAS
// ==============================

function getWeatherCondition(code, isDay = true) {

    if (code === 0) {
        return {
            description: "Céu limpo",
            icon: isDay ? "☀️" : "🌙"
        };
    }

    if ([1, 2].includes(code)) {
        return {
            description: "Parcialmente nublado",
            icon: isDay ? "🌤️" : "☁️"
        };
    }

    if (code === 3) {
        return {
            description: "Nublado",
            icon: "☁️"
        };
    }

    if ([45, 48].includes(code)) {
        return {
            description: "Neblina",
            icon: "🌫️"
        };
    }

    if ([51, 53, 55, 56, 57].includes(code)) {
        return {
            description: "Garoa",
            icon: "🌦️"
        };
    }

    if ([61, 63, 65, 66, 67].includes(code)) {
        return {
            description: "Chuva",
            icon: "🌧️"
        };
    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return {
            description: "Neve",
            icon: "❄️"
        };
    }

    if ([80, 81, 82].includes(code)) {
        return {
            description: "Pancadas de chuva",
            icon: "🌧️"
        };
    }

    if ([95, 96, 99].includes(code)) {
        return {
            description: "Tempestade",
            icon: "⛈️"
        };
    }

    return {
        description: "Condição indisponível",
        icon: "🌡️"
    };
}


// ==============================
// ESTADOS DA INTERFACE
// ==============================

function showMessage(message, isError = false) {

    statusMessage.textContent = message;

    statusMessage.classList.toggle("error", isError);
}

function setLoading(loading) {

    isLoading = loading;

    searchButton.disabled = loading;
    inputCity.disabled = loading;

    searchButton.textContent = loading
        ? "Buscando..."
        : "Buscar";
}


// ==============================
// REQUISIÇÕES HTTP
// ==============================

async function fetchData(url) {

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 12000);

    try {

        const response = await fetch(url, {
            signal: controller.signal
        });

        if (response.status === 429) {
            throw new Error(
                "Limite de consultas atingido. Tente novamente mais tarde."
            );
        }

        if (!response.ok) {
            throw new Error(
                "O serviço meteorológico está indisponível."
            );
        }

        const data = await response.json();

        if (data.error) {
            throw new Error(
                "Não foi possível obter os dados."
            );
        }

        return data;

    } catch (error) {

        if (error.name === "AbortError") {
            throw new Error(
                "A consulta demorou muito. Tente novamente."
            );
        }

        if (error instanceof TypeError) {
            throw new Error(
                "Falha de conexão. Verifique sua internet."
            );
        }

        throw error;

    } finally {

        clearTimeout(timeout);
    }
}


// ==============================
// LOCALIZAÇÃO DA CIDADE
// ==============================

async function getCityCoordinates(city) {

    const params = new URLSearchParams({
        name: city,
        count: "1",
        language: "pt",
        format: "json"
    });

    const data = await fetchData(
        `${GEOCODING_API}?${params}`
    );

    if (!data.results?.length) {

        throw new Error(
            "Cidade não encontrada. Verifique o nome informado."
        );
    }

    return data.results[0];
}


// ==============================
// CONSULTA METEOROLÓGICA
// ==============================

async function getWeather(latitude, longitude) {

    const params = new URLSearchParams({

        latitude: String(latitude),
        longitude: String(longitude),

        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "weather_code",
            "wind_speed_10m",
            "is_day"
        ].join(","),

        daily: [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min"
        ].join(","),

        temperature_unit: "celsius",
        wind_speed_unit: "kmh",
        timezone: "auto",
        forecast_days: "3"
    });

    const data = await fetchData(
        `${WEATHER_API}?${params}`
    );

    if (!data.current || !data.daily?.time?.length) {

        throw new Error(
            "Os dados meteorológicos estão incompletos."
        );
    }

    return data;
}


// ==============================
// FORMATAÇÃO
// ==============================

function formatValue(value, unit) {

    return Number.isFinite(value)
        ? `${Math.round(value)}${unit}`
        : "—";
}

function formatDay(date) {

    return new Intl.DateTimeFormat("pt-BR", {
        weekday: "short",
        timeZone: "UTC"
    }).format(
        new Date(`${date}T12:00:00Z`)
    );
}


// ==============================
// RENDERIZAR PREVISÃO
// ==============================

function renderForecast(daily) {

    forecastContainer.replaceChildren();

    daily.time.forEach((date, index) => {

        const condition = getWeatherCondition(
            daily.weather_code[index]
        );

        const card = document.createElement("article");
        card.className = "forecast-card";

        const information = document.createElement("div");

        const day = document.createElement("p");
        day.className = "forecast-day";

        day.textContent = index === 0
            ? "Hoje"
            : index === 1
                ? "Amanhã"
                : formatDay(date);

        const description = document.createElement("p");
        description.className = "forecast-description";
        description.textContent = condition.description;

        information.append(day, description);

        const icon = document.createElement("span");
        icon.className = "forecast-icon";
        icon.textContent = condition.icon;
        icon.setAttribute("aria-hidden", "true");

        const maxTemp = formatValue(
            daily.temperature_2m_max[index], "°"
        );

        const minTemp = formatValue(
            daily.temperature_2m_min[index], "°"
        );

        const temperature = document.createElement("p");
        temperature.className = "forecast-temp";

        temperature.textContent =
            `${maxTemp} / ${minTemp}`;

        temperature.setAttribute(
            "aria-label",
            `Máxima ${maxTemp}, mínima ${minTemp}`
        );

        card.append(
            information,
            icon,
            temperature
        );

        forecastContainer.append(card);
    });
}


// ==============================
// ATUALIZAR INTERFACE
// ==============================

function renderWeather(location, weather) {

    const current = weather.current;

    const condition = getWeatherCondition(
        current.weather_code,
        current.is_day !== 0
    );

    document.querySelector("#city").textContent =
        location.name;

    document.querySelector("#location").textContent = [
        location.admin1,
        location.country
    ].filter(Boolean).join(", ");

    document.querySelector("#temp").textContent =
        formatValue(current.temperature_2m, "°C");

    document.querySelector("#text-weather").textContent =
        condition.description;

    document.querySelector("#weather-icon").textContent =
        condition.icon;

    document.querySelector("#humidity").textContent =
        formatValue(current.relative_humidity_2m, "%");

    document.querySelector("#feels-like").textContent =
        formatValue(current.apparent_temperature, "°C");

    document.querySelector("#wind-speed").textContent =
        formatValue(current.wind_speed_10m, " km/h");

    renderForecast(weather.daily);

    weatherResult.hidden = false;

    showMessage("Consulta realizada com sucesso.");
}


// ==============================
// FUNÇÃO PRINCIPAL
// ==============================

async function searchCity(city) {

    if (isLoading) {
        return;
    }

    city = city.trim();

    if (city.length < 2) {

        showMessage(
            "Digite um nome de cidade válido.",
            true
        );

        return;
    }

    setLoading(true);

    weatherResult.hidden = true;

    showMessage("Consultando dados meteorológicos...");

    try {

        const location = await getCityCoordinates(city);

        const weather = await getWeather(
            location.latitude,
            location.longitude
        );

        renderWeather(location, weather);

    } catch (error) {

        showMessage(
            error.message || "Ocorreu um erro inesperado.",
            true
        );

    } finally {

        setLoading(false);
    }
}


// ==============================
// EVENTOS
// ==============================

searchForm.addEventListener("submit", event => {

    event.preventDefault();

    searchCity(inputCity.value);
});


// ==============================
// INICIALIZAÇÃO
// ==============================

inputCity.value = "Curitiba";

searchCity("Curitiba");