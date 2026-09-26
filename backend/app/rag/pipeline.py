import os
import re
from typing import List, Dict, Any, Optional
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

class DocumentChunk:
    def __init__(self, text: str, source: str, metadata: Optional[Dict[str, Any]] = None):
        self.text = text
        self.source = source
        self.metadata = metadata or {}

class RAGPipeline:
    def __init__(self, chunk_size: int = 600, overlap: int = 100):
        self.chunk_size = chunk_size
        self.overlap = overlap
        self.chunks: List[DocumentChunk] = []
        self.vectorizer: Optional[TfidfVectorizer] = None
        self.tfidf_matrix = None

    def chunk_text(self, text: str, source: str, metadata: Optional[Dict[str, Any]] = None) -> List[DocumentChunk]:
        """Splits long text into manageable chunks respecting paragraphs and sentences."""
        paragraphs = [p.strip() for p in re.split(r'\n\s*\n', text) if p.strip()]
        chunks = []
        
        current_chunk = ""
        for para in paragraphs:
            if len(current_chunk) + len(para) < self.chunk_size:
                current_chunk += "\n" + para if current_chunk else para
            else:
                if current_chunk:
                    chunks.append(DocumentChunk(current_chunk.strip(), source, metadata))
                # If paragraph itself is too large, split by sentences
                if len(para) > self.chunk_size:
                    sentences = re.split(r'(?<=[.!?])\s+', para)
                    sub_chunk = ""
                    for s in sentences:
                        if len(sub_chunk) + len(s) < self.chunk_size:
                            sub_chunk += " " + s if sub_chunk else s
                        else:
                            if sub_chunk:
                                chunks.append(DocumentChunk(sub_chunk.strip(), source, metadata))
                            sub_chunk = s
                    if sub_chunk:
                        current_chunk = sub_chunk
                else:
                    current_chunk = para

        if current_chunk:
            chunks.append(DocumentChunk(current_chunk.strip(), source, metadata))
        
        return chunks

    def add_document(self, text: str, source: str, metadata: Optional[Dict[str, Any]] = None):
        new_chunks = self.chunk_text(text, source, metadata)
        self.chunks.extend(new_chunks)
        self._index()

    def _index(self):
        """Indexes all loaded chunks into the vector store."""
        if not self.chunks:
            return
        corpus = [c.text for c in self.chunks]
        self.vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            max_features=5000
        )
        self.tfidf_matrix = self.vectorizer.fit_transform(corpus)

    def retrieve(self, query: str, top_k: int = 4, source_filter: Optional[str] = None) -> List[Dict[str, Any]]:
        """Retrieves top-k relevant chunks matching the query."""
        if not self.chunks or self.vectorizer is None or self.tfidf_matrix is None:
            return []

        query_vec = self.vectorizer.transform([query])
        similarities = cosine_similarity(query_vec, self.tfidf_matrix)[0]

        # Rank indices
        ranked_indices = np.argsort(similarities)[::-1]

        results = []
        for idx in ranked_indices:
            score = float(similarities[idx])
            chunk = self.chunks[idx]
            if source_filter and chunk.source != source_filter:
                continue
            results.append({
                "text": chunk.text,
                "source": chunk.source,
                "metadata": chunk.metadata,
                "relevance_score": round(score, 4)
            })
            if len(results) >= top_k:
                break

        return results
