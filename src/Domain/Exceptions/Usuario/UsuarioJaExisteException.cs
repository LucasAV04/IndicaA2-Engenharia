namespace Domain.Exceptions.Usuario
{
    public sealed class UsuarioJaExisteException() : DomainException("Já existe um usuário cadastrado com este e-mail.", "usuario_email_em_uso");
}
