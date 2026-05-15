import React, { useMemo, useState } from "react";

export default function App() {
  const [cnpj, setCnpj] = useState("");
  const [data, setData] = useState(null);
  const [rawJsonVisible, setRawJsonVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const cleanedCnpj = cnpj.replace(/\D/g, "");

  const formatCNPJ = (value) => {
    return value
      .replace(/\D/g, "")
      .replace(/^(\d{2})(\d)/, "$1.$2")
      .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1/$2")
      .replace(/(\d{4})(\d)/, "$1-$2")
      .slice(0, 18);
  };

  const formatCEP = (cep) => {
    if (!cep) return "-";
    const value = cep.replace(/\D/g, "");
    return value.replace(/^(\d{5})(\d)/, "$1-$2");
  };

  const formatPhone = (phone) => {
    if (!phone) return "-";

    const value = phone.replace(/\D/g, "");

    if (value.length === 11) {
      return value.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
    }

    if (value.length === 10) {
      return value.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
    }

    return phone;
  };

  const formatDate = (date) => {
    if (!date) return "-";

    try {
      const d = new Date(date);

      if (isNaN(d)) return date;

      return d.toLocaleDateString("pt-BR");
    } catch {
      return date;
    }
  };

  const formatCurrency = (value) => {
    if (value === null || value === undefined) return "-";

    return Number(value).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const formatBoolean = (value) => {
    if (value === true) return "Sim";
    if (value === false) return "Não";
    return value;
  };

  const prettifyKey = (key) => {
    return key
      .replace(/_/g, " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const detectAndFormat = (key, value) => {
    if (value === null || value === undefined || value === "") {
      return "-";
    }

    if (typeof value === "boolean") {
      return formatBoolean(value);
    }

    if (
      key.toLowerCase().includes("cnpj") &&
      typeof value === "string"
    ) {
      return formatCNPJ(value);
    }

    if (key.toLowerCase().includes("cep")) {
      return formatCEP(String(value));
    }

    if (
      key.toLowerCase().includes("telefone") ||
      key.toLowerCase().includes("ddd")
    ) {
      return formatPhone(String(value));
    }

    if (
      key.toLowerCase().includes("capital")
    ) {
      return formatCurrency(value);
    }

    if (
      key.toLowerCase().includes("data")
    ) {
      return formatDate(value);
    }

    return String(value);
  };

  const countFilledFields = (obj) => {
    let count = 0;

    const traverse = (item) => {
      if (Array.isArray(item)) {
        item.forEach(traverse);
        return;
      }

      if (item && typeof item === "object") {
        Object.values(item).forEach(traverse);
        return;
      }

      if (
        item !== null &&
        item !== undefined &&
        item !== ""
      ) {
        count++;
      }
    };

    traverse(obj);

    return count;
  };

  const totalFields = useMemo(() => {
    if (!data) return 0;
    return countFilledFields(data);
  }, [data]);

  const consultarCNPJ = async () => {
    setLoading(true);
    setError("");
    setData(null);

    try {
      if (cleanedCnpj.length !== 14) {
        throw new Error("Digite um CNPJ válido.");
      }

      const response = await fetch(
        `https://publica.cnpj.ws/cnpj/${cleanedCnpj}`
      );

      if (!response.ok) {
        throw new Error("CNPJ não encontrado.");
      }

      const json = await response.json();

      setData(json);
    } catch (err) {
      setError(err.message || "Erro ao consultar.");
    } finally {
      setLoading(false);
    }
  };

  const copyJson = async () => {
    if (!data) return;

    await navigator.clipboard.writeText(
      JSON.stringify(data, null, 2)
    );

    alert("JSON copiado!");
  };

  const renderValue = (key, value) => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return (
        <span className="text-zinc-400 italic">
          Não informado
        </span>
      );
    }

    if (typeof value === "object") {
      return renderDynamicData(value);
    }

    return (
      <span className="break-words text-zinc-800">
        {detectAndFormat(key, value)}
      </span>
    );
  };

  const renderDynamicData = (obj) => {
    if (Array.isArray(obj)) {
      if (obj.length === 0) {
        return (
          <span className="text-zinc-400 italic">
            Lista vazia
          </span>
        );
      }

      return (
        <div className="space-y-3">
          {obj.map((item, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-200 bg-zinc-50 p-4"
            >
              {typeof item === "object" ? (
                renderDynamicData(item)
              ) : (
                <div>{String(item)}</div>
              )}
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(obj).map(([key, value]) => (
          <div
            key={key}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {prettifyKey(key)}
            </div>

            <div className="text-sm">
              {renderValue(key, value)}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-zinc-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-3xl bg-white p-6 shadow-xl md:p-10">
          <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-zinc-900">
                Consulta CNPJ
              </h1>

              <p className="mt-2 text-zinc-500">
                Consulta completa utilizando API pública.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row">
              <input
                type="text"
                placeholder="00.000.000/0000-00"
                value={cnpj}
                onChange={(e) =>
                  setCnpj(formatCNPJ(e.target.value))
                }
                className="w-full rounded-2xl border border-zinc-300 bg-white px-5 py-4 text-lg outline-none transition focus:border-black md:w-[320px]"
              />

              <button
                onClick={consultarCNPJ}
                disabled={loading}
                className="rounded-2xl bg-black px-6 py-4 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Consultando..." : "Consultar"}
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-20">
              <div className="h-14 w-14 animate-spin rounded-full border-4 border-zinc-300 border-t-black" />
            </div>
          )}

          {data && (
            <>
              <div className="mb-8 grid gap-5 lg:grid-cols-4">
                <div className="rounded-2xl bg-black p-5 text-white">
                  <div className="text-sm opacity-70">
                    Razão Social
                  </div>

                  <div className="mt-2 text-lg font-bold">
                    {data.razao_social || "-"}
                  </div>
                </div>

                <div className="rounded-2xl bg-zinc-900 p-5 text-white">
                  <div className="text-sm opacity-70">
                    Nome Fantasia
                  </div>

                  <div className="mt-2 text-lg font-bold">
                    {data.estabelecimento?.nome_fantasia || "-"}
                  </div>
                </div>

                <div className="rounded-2xl bg-zinc-800 p-5 text-white">
                  <div className="text-sm opacity-70">
                    Situação
                  </div>

                  <div className="mt-2 text-lg font-bold">
                    {data.estabelecimento?.situacao_cadastral ||
                      "-"}
                  </div>
                </div>

                <div className="rounded-2xl bg-zinc-700 p-5 text-white">
                  <div className="text-sm opacity-70">
                    Campos preenchidos
                  </div>

                  <div className="mt-2 text-3xl font-bold">
                    {totalFields}
                  </div>
                </div>
              </div>

              <div className="mb-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                <InfoCard
                  title="CNPJ"
                  value={formatCNPJ(data.cnpj || "")}
                />

                <InfoCard
                  title="Telefone"
                  value={formatPhone(
                    data.estabelecimento?.telefone1
                  )}
                />

                <InfoCard
                  title="E-mail"
                  value={data.estabelecimento?.email}
                />

                <InfoCard
                  title="Capital Social"
                  value={formatCurrency(
                    data.capital_social
                  )}
                />

                <InfoCard
                  title="Cidade / UF"
                  value={`${data.estabelecimento?.cidade?.nome || "-"
                    } / ${data.estabelecimento?.estado?.sigla || "-"
                    }`}
                />

                <InfoCard
                  title="CEP"
                  value={formatCEP(
                    data.estabelecimento?.cep || ""
                  )}
                />

                <InfoCard
                  title="Endereço"
                  value={`${data.estabelecimento?.tipo_logradouro || ""
                    } ${data.estabelecimento?.logradouro || ""
                    }, ${data.estabelecimento?.numero || ""
                    }`}
                />

                <InfoCard
                  title="CNAE"
                  value={
                    data.estabelecimento?.atividade_principal
                      ?.descricao || "-"
                  }
                />
              </div>

              <div className="mb-8 flex flex-wrap gap-3">
                <button
                  onClick={() =>
                    setRawJsonVisible(!rawJsonVisible)
                  }
                  className="rounded-xl border border-zinc-300 px-4 py-3 font-medium transition hover:bg-zinc-100"
                >
                  {rawJsonVisible
                    ? "Ocultar JSON"
                    : "Ver JSON bruto"}
                </button>

                <button
                  onClick={copyJson}
                  className="rounded-xl bg-zinc-900 px-4 py-3 font-medium text-white transition hover:opacity-90"
                >
                  Copiar JSON
                </button>
              </div>

              {rawJsonVisible && (
                <div className="mb-10 overflow-auto rounded-2xl bg-zinc-950 p-6 text-sm text-green-400">
                  <pre>
                    {JSON.stringify(data, null, 2)}
                  </pre>
                </div>
              )}

              <div>
                <h2 className="mb-5 text-2xl font-bold text-zinc-900">
                  Todos os Dados da API
                </h2>

                {renderDynamicData(data)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoCard({ title, value }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="text-sm font-medium text-zinc-500">
        {title}
      </div>

      <div className="mt-2 break-words text-lg font-semibold text-zinc-900">
        {value || "-"}
      </div>
    </div>
  );
}