namespace Domain.Exceptions
{
    public class DomainException:Exception
    {
        public DomainException(string message, string? codigoOperacional = null): base(message)
        {
            CodigoOperacional = codigoOperacional;
        }

        public string? CodigoOperacional { get; }
    }
}
