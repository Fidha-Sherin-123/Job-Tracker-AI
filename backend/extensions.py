"""Shared Flask extension objects.

Keeping them in one file avoids circular imports between app.py and the
models/routes modules.
"""

from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
jwt = JWTManager()
cors = CORS()
