from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str
    PROJECT_VERSION: str
    PROJECT_DESCRIPTION: str

    DATABASE_HOST: str
    DATABASE_PORT: int
    DATABASE_NAME: str
    DATABASE_USER: str
    DATABASE_PASSWORD: str

    SECRET_KEY: str
    ALGORITHM: str

    CHAT_MEMORY_MAX_MESSAGES: int = 20
    CHAT_MEMORY_MAX_CHARS: int = 12000

    RETRIEVAL_TOP_K: int = 3
    RETRIEVAL_CANDIDATE_K: int = 10
    HYBRID_SEARCH_ENABLED: bool = True
    RERANK_ENABLED: bool = True
    RERANK_MODEL: str = "cross-encoder/ms-marco-MiniLM-L-6-v2"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )


settings = Settings()