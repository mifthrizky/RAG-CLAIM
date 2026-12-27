from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    groq_api_key: str
    groq_model: str = "openai/gpt-oss-20b"
    embedding_model: str = "intfloat/multilingual-e5-small"
    pinecone_api_key: str
    pinecone_index_name: str = "rag-claim-clauses"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()