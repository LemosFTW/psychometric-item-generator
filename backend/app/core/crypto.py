"""Symmetric encryption of secrets stored in the database, such as LLM API keys."""

from cryptography.fernet import Fernet, InvalidToken


class SecretDecryptionError(RuntimeError):
    """Raised when a stored secret cannot be decrypted, usually because SECRET_KEY changed."""


class SecretCipher:
    """Encrypts and decrypts short secrets with a Fernet key."""

    def __init__(self, key: str) -> None:
        """Create a cipher from a Fernet key (the application's SECRET_KEY)."""
        self._fernet = Fernet(key.encode())

    def encrypt(self, plaintext: str) -> str:
        """Return the encrypted form of `plaintext`, safe to store in the database."""
        return self._fernet.encrypt(plaintext.encode()).decode()

    def decrypt(self, ciphertext: str) -> str:
        """Return the original secret; raise SecretDecryptionError if the key does not match."""
        try:
            return self._fernet.decrypt(ciphertext.encode()).decode()
        except InvalidToken as error:
            raise SecretDecryptionError(
                "Não foi possível ler a chave salva. A SECRET_KEY pode ter sido trocada "
                "depois que a chave foi cadastrada; cadastre a chave de API novamente."
            ) from error
