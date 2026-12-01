import pytest
from cryptography.fernet import Fernet

from app.core.crypto import SecretCipher, SecretDecryptionError


def test_given_a_secret_when_encrypting_then_ciphertext_hides_it_and_decrypts_back() -> None:
    # Given
    cipher = SecretCipher(Fernet.generate_key().decode())
    api_key = "sk-test-123"

    # When
    ciphertext = cipher.encrypt(api_key)

    # Then
    assert api_key not in ciphertext
    assert cipher.decrypt(ciphertext) == api_key


def test_given_secret_key_changed_when_decrypting_then_asks_to_reenter_api_key() -> None:
    # Given
    original = SecretCipher(Fernet.generate_key().decode())
    ciphertext = original.encrypt("sk-test-123")
    after_key_change = SecretCipher(Fernet.generate_key().decode())

    # When / Then
    with pytest.raises(SecretDecryptionError, match="cadastre a chave de API novamente"):
        after_key_change.decrypt(ciphertext)
