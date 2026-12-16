import os
from pathlib import Path

import mysql.connector
from dotenv import load_dotenv

# Find the project-root .env file based on this file's location.
PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=PROJECT_ROOT / ".env")


def get_db_connection():
    """Connect to MySQL using settings from the environment."""
    # Read each setting from the environment instead of storing credentials here.
    settings = {
        "host": os.getenv("DB_HOST"),
        "user": os.getenv("DB_USER"),
        "password": os.getenv("DB_PASSWORD"),
        "database": os.getenv("DB_NAME"),
    }

    # Tell the developer which setting is missing without displaying its value.
    missing_settings = [
        name for name, value in (
            ("DB_HOST", settings["host"]),
            ("DB_USER", settings["user"]),
            ("DB_PASSWORD", settings["password"]),
            ("DB_NAME", settings["database"]),
        )
        if not value
    ]
    if missing_settings:
        raise ValueError(
            "Missing required database setting(s): "
            + ", ".join(missing_settings)
            + ". Check the project-root .env file."
        )

    # Return the connection so the caller can use it and close it when finished.
    try:
        return mysql.connector.connect(**settings)
    except mysql.connector.Error:
        # Do not include the connector error, which could reveal connection details.
        raise ConnectionError(
            "Could not connect to the NalVazhi database. "
            "Check that MySQL is running and the connection settings are correct."
        ) from None
