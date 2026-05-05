# Pneumonia Detection — Flask Web App

A simple web application that uses a trained CNN model to classify
chest X-ray images as **NORMAL** or **PNEUMONIA**.

## Project structure

```
flask_app/
├── app.py                  ← Flask application (main file)
├── requirements.txt        ← Python dependencies
├── README.md               ← This file
├── templates/
│   ├── index.html          ← Homepage (upload form)
│   └── result.html         ← Result page (prediction output)
└── static/
    ├── css/
    │   └── style.css       ← All styles
    └── js/
        └── main.js         ← Preview + drag-and-drop logic

pneumonia_model.h5          ← Your trained model (one level up)
```

## How to run

### Step 1 — Install dependencies

```bash
cd flask_app
pip install -r requirements.txt
```

### Step 2 — Make sure the model file is in place

The app expects `pneumonia_model.h5` to be in the **project root**
(one folder above `flask_app/`).

```
your_project/
├── pneumonia_model.h5   ← here
└── flask_app/
    └── app.py
```

### Step 3 — Run the app

```bash
python app.py
```

You should see:
```
Loading model from: ../pneumonia_model.h5
Model loaded successfully.
 * Running on http://127.0.0.1:5000
```

### Step 4 — Open in browser

Go to: **http://127.0.0.1:5000**

Upload any chest X-ray image (JPG or PNG) and click **Analyse X-Ray**.
