from sqlalchemy.orm import sessionmaker
from sqlalchemy.engine import create_engine


db_url = "postgresql://nanashi:nanashi0210@localhost:5432/aiNotes"
engine = create_engine (db_url)
sessionLocal = sessionmaker(autocommit = False, autoflush=False, bind=engine)

