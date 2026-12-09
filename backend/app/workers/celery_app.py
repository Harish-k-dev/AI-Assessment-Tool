from celery import Celery

from app.config import get_settings

settings = get_settings()

celery_app = Celery(
    "tce_assessment",
    broker=settings.redis_url,
    backend=settings.redis_url,
)
celery_app.conf.update(
    timezone="UTC",
    enable_utc=True,
    beat_schedule={
        "check-deadlines-every-60s": {
            "task": "app.workers.tasks.check_deadlines",
            "schedule": 60.0,
        }
    },
)
celery_app.autodiscover_tasks(["app.workers"])
