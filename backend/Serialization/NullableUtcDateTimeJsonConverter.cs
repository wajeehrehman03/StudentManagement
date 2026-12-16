using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace StudentManagementAPI.Serialization;

public sealed class NullableUtcDateTimeJsonConverter : JsonConverter<DateTime?>
{
    private const string UtcTimestampFormat = "yyyy-MM-dd'T'HH:mm:ss.fff'Z'";

    public override DateTime? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        return reader.TokenType == JsonTokenType.Null
            ? null
            : reader.GetDateTime().ToUniversalTime();
    }

    public override void Write(Utf8JsonWriter writer, DateTime? value, JsonSerializerOptions options)
    {
        if (value.HasValue)
        {
            writer.WriteStringValue(value.Value.ToUniversalTime().ToString(UtcTimestampFormat, CultureInfo.InvariantCulture));
        }
        else
        {
            writer.WriteNullValue();
        }
    }
}
