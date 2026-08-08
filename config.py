# Database and ML Configuration file for AgriFair
import os

DATABASE_CONFIG = {
    "engine": "sqlite3",
    "db_name": "agrifair.db",
    "tables": {
        "mandi_prices": "Stores historical and daily mandi price arrivals",
        "predictions": "Stores real-time ML predicted prices on farmer request",
        "farmer_listings": "Stores marketplace listings created by farmers",
        "buyer_orders": "Stores buy offers made by traders and buyers"
    }
}

ML_MODEL_CONFIG = {
    "model_type": "LinearRegressionWithFeatureEngineering",
    "moving_averages": [7, 30],
    "seasonality_weights": {
        "harvest_season": 0.95,
        "lean_season": 1.08,
        "normal_season": 1.00
    }
}
