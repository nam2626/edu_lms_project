-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;
-- Enable uuid-ossp for id generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop table if exists to ensure clean state during development (Optional, use carefully)
-- DROP TABLE IF EXISTS vector_store;

-- Create vector_store table compatible with Spring AI PgVectorStore
CREATE TABLE IF NOT EXISTS vector_store (
	id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
	content text,
	metadata jsonb,
	embedding vector(1536) -- Standard dimension for OpenAI embeddings
);

-- Index for faster similarity search
CREATE INDEX IF NOT EXISTS vector_store_embedding_idx ON vector_store USING hnsw (embedding vector_cosine_ops);
