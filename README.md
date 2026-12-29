# AgriSense: smart agriculture with tomato leaf disease detection
MERN + Python ML and DL + animated 3D farm + 3D chatbot + interactive charts.

Needs Node 18+ and MongoDB (local, or set MONGO_URI).

    npm install
    npm run dev     # builds, then open http://localhost:5000
    npm test        # uses and then deletes the agri_test database

Retrain: `python ml/train.py <PlantVillage>/raw/color` (needs torch, numpy, pillow).
Data: https://github.com/spMohanty/PlantVillage-Dataset (cite it in your report).

Limits: tomato only, 4 classes, trained on plain-background photos, so field photos will be less accurate.
It cannot tell whether a photo is a tomato leaf. Sensors and irrigation data are simulated. No login.

## Python machine learning and deep learning (`ml/suite.py`)
- Deep learning forecasting: LSTM, GRU, 1D CNN, Transformer
- Machine learning dry-soil classifiers: XGBoost, Random Forest, Gradient Boosting, Logistic Regression, SVM
- Anomaly detection: Isolation Forest, LSTM Autoencoder

Needs Python 3.10+. Install once, then `npm run dev` starts the model service for you:

    pip install -r ml/requirements.txt

The service uses port 8765 (change it with `ML_PORT`). If it cannot start, the dashboard switches to a
labelled backup mode (trend estimate and built-in logistic regression) and shows Python's error message.
If `python`/`python3` is not on your PATH, set `PYTHON` to its full path.
To retrain: `cd ml && python suite.py`. If the saved models do not load on your library
versions, the service trains them again on the first request (about a minute).
Tests: `cd ml && python -m pytest`.

All sensor data is **simulated**, so the scores show the pipeline works, not real-field accuracy.
Forecasts and dry risk assume nobody irrigates during the next 6 readings.
The chatbot uses pattern matching; it is not a large language model.

## Real sensor input
Zones show simulated data until hardware posts readings (it reverts after 30 s of silence):

    POST /api/sensor/North  {"moisture": 41, "temp": 30, "humidity": 62}

The route has no authentication: use it on a trusted network only.
