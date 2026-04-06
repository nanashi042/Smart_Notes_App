from fastapi import FastAPI , Depends
from NOTES import Notes
import db_model
from db_session import sessionLocal , engine
from sqlalchemy.orm import Session

app = FastAPI()

db_model.Base.metadata.create_all(bind= engine)


def get_db():
    db = sessionLocal()
    try : 
        yield db 
    finally:
        db.close()

def init_db():
    db = sessionLocal()
    try:
        existing_note = db.query(db_model.Notes).filter(db_model.Notes.id == 1).first()
        if not existing_note:
            note = db_model.Notes(
                id=1,
                title="DEVELOPMENT",
                content="i dunno maybe something",
            )
            db.add(note)
            db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


@app.on_event("startup")
def startup_seed_data():
    init_db()
    

@app.get("/")
def home(db: Session = Depends(get_db)):
    db_notes = db.query(db_model.Notes).all()
    return db_notes    


@app.get("/notes/{id}")
def get_note(id: int, db: Session = Depends(get_db)):
    note = db.query(db_model.Notes).filter(db_model.Notes.id == id).first()
    if note:
        return note
    return {"message": "Note not found"}

@app.post("/notes/")
def create_note(note: Notes , db: Session = Depends(get_db)):
    db_note = db_model.Notes(**note.model_dump())
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    return db_note

