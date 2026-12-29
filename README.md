# 🌱 AgriSense – AI-Powered Smart Agriculture & Predictive Farming System

\<p align="center">   \<strong>Smart Agriculture | Artificial Intelligence | Machine Learning | Deep Learning | 3D Visualization\</strong> \</p>

AgriSense is an AI-powered smart agriculture platform designed to support intelligent farming through tomato leaf disease detection, soil moisture monitoring, predictive irrigation, weather forecasting, and machine learning-based agricultural insights. The system combines a MERN-based web application with Python-powered Machine Learning and Deep Learning models to provide an interactive farm monitoring experience.

The platform features an animated 3D farm environment, interactive analytics dashboards, real-time sensor data integration, and an AI-powered virtual farming assistant named **Sprout AI**.

---

## 🚀 Project Overview

Agriculture plays an important role in food production, but farmers face challenges such as plant diseases, inefficient irrigation, changing weather conditions, and limited access to predictive agricultural information.

AgriSense addresses these challenges by integrating Artificial Intelligence, Machine Learning, Deep Learning, and web technologies into a single smart farming platform.

The system monitors multiple farm zones, analyzes environmental conditions, predicts future soil moisture levels, identifies irrigation requirements, and detects tomato leaf diseases through image analysis.

## 🎯 Project Objectives

- 🌱 Develop an AI-powered smart agriculture monitoring platform.
- 🍃 Detect tomato leaf diseases using Deep Learning.
- 💧 Monitor soil moisture and identify irrigation requirements.
- 🔮 Predict future soil moisture using ML and DL models.
- 🌡️ Monitor temperature and humidity across farm zones.
- 🌦️ Integrate weather forecasting for agricultural awareness.
- 📊 Visualize agricultural data through interactive charts.
- 🤖 Develop an intelligent farming assistant for agricultural queries.
- 🚜 Support external sensor integration for future smart farming applications.

## ✨ Key Features

### 1. 🌾 Interactive 3D Farm Dashboard

- Animated 3D agricultural environment.
- Four farm monitoring zones: North, East, South, and West.
- Visual representation of agricultural monitoring.
- Interactive dashboard with agricultural statistics.

### 2. 🍃 AI-Based Tomato Leaf Disease Detection

- Upload tomato leaf images.
- Analyze images using a CNN-based model.
- Identify four tomato leaf categories:
  - Healthy
  - Early Blight
  - Late Blight
  - Leaf Mold
- Display prediction confidence.
- Provide disease-related recommendations.

### 3. 💧 Smart Irrigation Monitoring

- Monitor soil moisture levels.
- Analyze temperature and humidity.
- Identify zones requiring irrigation.
- Predict irrigation requirements using machine learning.
- Trigger simulated irrigation through dashboard controls.

### 4. 🔮 Predictive Maintenance and Agricultural Analytics

- Analyze historical sensor readings.
- Forecast future soil moisture levels.
- Identify unusual sensor patterns.
- Calculate dry-soil risk.
- Compare different Machine Learning and Deep Learning models.

### 5. 🌦️ Weather Forecasting

- Live weather information.
- Temperature monitoring.
- Humidity information.
- Wind speed monitoring.
- 24-hour temperature forecasting.
- Rain probability visualization.
- Search weather information by location.

### 6. 🤖 Sprout AI – Virtual Farming Assistant

- Interactive 3D chatbot.
- Ask questions about farm conditions.
- Receive irrigation recommendations.
- Request moisture forecasts.
- Get tomato disease information.
- Execute simulated irrigation commands.
- Voice input and text-to-speech support.

### 7. 📊 Interactive Analytics

- Soil moisture charts.
- Temperature and humidity statistics.
- Predictive analytics.
- Machine Learning and Deep Learning model metrics.
- Historical sensor readings.

### 8. 📷 Farm Camera and Photos

- Live webcam preview.
- Add personal farm photographs.
- Display agricultural reference photographs.
- Monitor farm-related visual information.

---

## 🧠 Machine Learning & Deep Learning

AgriSense integrates multiple Machine Learning and Deep Learning algorithms for agricultural prediction and analysis.

### Machine Learning Models

| Algorithm                    | Application               |
| ---------------------------- | ------------------------- |
| XGBoost                      | Dry-soil risk prediction  |
| Random Forest                | Irrigation classification |
| Gradient Boosting            | Agricultural prediction   |
| Logistic Regression          | Irrigation prediction     |
| Support Vector Machine (SVM) | Classification            |
| Isolation Forest             | Anomaly detection         |

### Deep Learning Models

| Model            | Application                   |
| ---------------- | ----------------------------- |
| CNN              | Tomato leaf disease detection |
| LSTM             | Soil moisture forecasting     |
| GRU              | Time-series forecasting       |
| 1D CNN           | Sensor sequence analysis      |
| Transformer      | Time-series forecasting       |
| LSTM Autoencoder | Anomaly detection             |

**Note:** The sensor forecasting and classification models are trained and evaluated using simulated sensor data. Their metrics demonstrate the implemented model pipeline, not validated real-world agricultural accuracy.

## 🏗️ System Architecture

The project follows a full-stack architecture connecting the frontend, backend, database, and AI/ML services.

```text
             USER
               |
               ▼
       REACT FRONTEND
               |
       Interactive Dashboard
               |
       ┌───────┴────────┐
       ▼                ▼
   3D FARM          SPROUT AI
       |                |
       └───────┬────────┘
               |
               ▼
       NODE.JS + EXPRESS
               |
       ┌───────┼──────────┐
       ▼       ▼          ▼
    MongoDB  Python ML   REST APIs
               |
       ┌───────┼──────────┐
       ▼       ▼          ▼
      CNN     LSTM      XGBoost
       |       |          |
       ▼       ▼          ▼
   Disease  Forecast  Irrigation
   Detection          Prediction
               |
               ▼
        ANALYTICS DASHBOARD
```

## 🛠️ Technology Stack

### Frontend

- React.js
- JavaScript
- HTML5
- CSS3
- Vite
- Three.js
- Chart.js

### Backend

- Node.js
- Express.js
- REST API
- MongoDB
- Mongoose

### Artificial Intelligence & Machine Learning

- Python
- PyTorch
- Scikit-learn
- XGBoost
- NumPy
- Pandas
- Joblib
- FastAPI

### External APIs

- Open-Meteo Weather API
- Open-Meteo Geocoding API
- Wikimedia Commons API

### Development Tools

- Visual Studio Code
- Git
- GitHub
- npm
- Python

## 📂 Project Structure

```text
AgriSense/
│
├── client/
│   ├── public/
│   │   └── favicon.svg
│   │
│   ├── src/
│   │   ├── Analytics.jsx
│   │   ├── api.js
│   │   ├── Bot3D.jsx
│   │   ├── Chat.jsx
│   │   ├── Chart.jsx
│   │   ├── Farm.jsx
│   │   ├── Hero3D.jsx
│   │   ├── Panels.jsx
│   │   ├── Photos.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   │
│   ├── index.html
│   └── vite.config.js
│
├── server/
│   ├── model/
│   │   └── model.json
│   ├── ai.js
│   ├── app.js
│   ├── index.js
│   └── package.json
│
├── ml/
│   ├── model.py
│   ├── service.py
│   ├── suite.py
│   ├── train.py
│   ├── requirements.txt
│   ├── dl.pt
│   ├── ml.joblib
│   └── suite_metrics.json
│
├── tests/
│   ├── app.test.js
│   └── insights.test.js
│
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js 18 or above
- npm
- Python 3.10 or above
- MongoDB
- Visual Studio Code

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd agrisense
```

### Step 2: Install Node Dependencies

```bash
npm install
```

### Step 3: Install Python Dependencies

```bash
pip install -r ml/requirements.txt
```

### Step 4: Start MongoDB

Make sure MongoDB is running locally.

Default connection:

```text
mongodb://127.0.0.1:27017/agri
```

Alternatively, configure the `MONGO_URI` environment variable.

### Step 5: Run the Application

```bash
npm run dev
```

This command builds the React frontend and starts the Node.js server. The server also attempts to start the Python ML/DL service automatically.

### Step 6: Open in Browser

```text
http://localhost:5000
```

---

## 🔌 API Endpoints

| Method | Endpoint              | Description                       |
| ------ | --------------------- | --------------------------------- |
| GET    | `/api/field`          | Retrieve farm zone information    |
| POST   | `/api/water/:name`    | Irrigate a selected zone          |
| POST   | `/api/sensor/:name`   | Receive external sensor readings  |
| POST   | `/api/predict`        | Predict tomato leaf disease       |
| GET    | `/api/history`        | Retrieve sensor history           |
| GET    | `/api/metrics`        | Retrieve ML/DL metrics            |
| GET    | `/api/model-status`   | Check Python model service status |
| GET    | `/api/insights/:name` | Retrieve predictive insights      |
| GET    | `/api/scans`          | Retrieve recent disease scans     |
| POST   | `/api/chat`           | Communicate with Sprout AI        |

### External Sensor Integration

The backend supports receiving sensor readings through an API endpoint.

Example request:

```http
POST /api/sensor/North
Content-Type: application/json
```

Example JSON:

```json
{
  "moisture": 41,
  "temp": 30,
  "humidity": 62
}
```

Sensor readings are accepted for the four configured farm zones.

## 📊 Dataset

**Tomato Leaf Disease Dataset:**

PlantVillage Dataset

Source: [https://github.com/spMohanty/PlantVillage-Dataset](https://github.com/spMohanty/PlantVillage-Dataset)

The project uses tomato leaf images for disease classification.

Supported categories:

- Healthy
- Early Blight
- Late Blight
- Leaf Mold

**Sensor Dataset:**

The current sensor forecasting and irrigation models use synthetically generated sensor readings containing:

- Soil moisture
- Temperature
- Humidity

These simulated readings are used for model training, testing, and evaluation.

## 🧪 Testing

Run the Node.js tests:

```bash
npm test
```

Run Python ML tests:

```bash
cd ml
python -m pytest
```

The project includes backend and model-related test files.

## ⚠️ Current Limitations

- Tomato leaf disease detection is limited to four classes.
- The leaf classifier is trained using plain-background images, so field-image predictions may be less accurate.
- It does not currently verify whether an uploaded image actually contains a tomato leaf.
- Farm sensor readings are simulated by default.
- Real hardware integration requires external sensor devices.
- Irrigation and pump operations are simulated.
- Predictive model evaluation uses simulated sensor data.
- Sprout AI uses rule-based pattern matching rather than a large language model.
- The application currently does not include user authentication.

## 🔮 Future Enhancements

- Integrate ESP32 and IoT-based agricultural sensors.
- Connect real soil moisture, temperature, and humidity sensors.
- Implement automatic irrigation using hardware-controlled pumps.
- Expand disease detection to additional crops.
- Improve disease detection using larger and more diverse datasets.
- Integrate advanced AI-powered agricultural recommendations.
- Add farmer authentication and role-based access.
- Develop mobile-friendly agricultural monitoring.
- Integrate soil nutrient analysis.
- Improve model accuracy using real agricultural field data.

## 🌍 Expected Impact

AgriSense aims to support smarter agricultural practices through AI-powered monitoring, disease identification, predictive irrigation, and data-driven decision-making.

By combining modern web development with Machine Learning, Deep Learning, and IoT integration capabilities, the project provides a foundation for intelligent and sustainable farming.

## 👨‍💻 Developer

**Shaik Shane Rabbani**

Aspiring Software Engineer | Full-Stack Developer | AI Enthusiast

GitHub: [https://github.com/RABBANI2006-wq](https://github.com/RABBANI2006-wq)

LinkedIn: [https://linkedin.com/in/shaik-shane-rabbani-a31b3a409/](https://linkedin.com/in/shaik-shane-rabbani-a31b3a409/)

---

\<p align="center">
&#x20; 🌱 \<strong>AgriSense – Empowering Agriculture Through Artificial Intelligence.\</strong>
\</p>
