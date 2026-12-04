import { useState, useEffect } from "react";
import { api } from "../services/api";
import { useNavigate, Link } from "react-router-dom";
import "../styles/Dashboard.css"; // Reutilizando o CSS do dashboard para manter o padrão visual

// Tipagem para as opções dos selects (Categoria e Fornecedor)
interface Option {
  id: string;
  name: string;
}

export function ProductForm() {
  const navigate = useNavigate();

  // Estados do formulário
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [supplierId, setSupplierId] = useState("");

  // Estados para as listas de opções
  const [categories, setCategories] = useState<Option[]>([]);
  const [suppliers, setSuppliers] = useState<Option[]>([]);

  // Carrega categorias e fornecedores ao abrir a página
  useEffect(() => {
    // Busca categorias
    api
      .get("/categories")
      .then((res) => setCategories(res.data))
      .catch((err) => console.error("Erro ao carregar categorias", err));

    // Busca fornecedores
    api
      .get("/suppliers")
      .then((res) => setSuppliers(res.data))
      .catch((err) => console.error("Erro ao carregar fornecedores", err));
  }, []);

  // Função de Salvar
  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); // Evita recarregar a página

    if (!categoryId || !supplierId) {
      alert("Por favor, selecione uma Categoria e um Fornecedor.");
      return;
    }

    try {
      await api.post("/products", {
        name,
        description,
        categoryId,
        supplierId,
      });

      alert("Produto cadastrado com sucesso!");
      navigate("/products"); // Volta para a lista de produtos
    } catch (error) {
      console.error(error);
      alert("Erro ao salvar produto. Verifique se os dados estão corretos.");
    }
  }

  return (
    <div className="dashboard-container">
      {/* HEADER */}
      <header className="dashboard-header">
        <h1>Novo Produto</h1>
        {/* Botão de Cancelar/Voltar */}
        <Link
          to="/products"
          className="btn-pos"
          style={{ backgroundColor: "#7f8c8d" }}
        >
          Voltar
        </Link>
      </header>

      {/* CONTEÚDO DO FORMULÁRIO */}
      <div className="dashboard-content">
        <div className="panel" style={{ maxWidth: "600px", margin: "0 auto" }}>
          <form
            onSubmit={handleSave}
            style={{ display: "flex", flexDirection: "column", gap: "15px" }}
          >
            {/* Nome */}
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label
                style={{
                  marginBottom: "5px",
                  display: "block",
                  fontWeight: "bold",
                }}
              >
                Nome do Produto
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Ex: Arroz Tio João 5kg"
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #ccc",
                  borderRadius: "5px",
                }}
              />
            </div>

            {/* Descrição */}
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label
                style={{
                  marginBottom: "5px",
                  display: "block",
                  fontWeight: "bold",
                }}
              >
                Descrição
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhes adicionais (opcional)..."
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #ccc",
                  borderRadius: "5px",
                }}
              />
            </div>

            {/* Select de Categoria */}
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label
                style={{
                  marginBottom: "5px",
                  display: "block",
                  fontWeight: "bold",
                }}
              >
                Categoria
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "5px",
                  border: "1px solid #ccc",
                  background: "white",
                }}
              >
                <option value="">Selecione...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {categories.length === 0 && (
                <small style={{ color: "red" }}>
                  Nenhuma categoria encontrada. Cadastre uma antes.
                </small>
              )}
            </div>

            {/* Select de Fornecedor */}
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label
                style={{
                  marginBottom: "5px",
                  display: "block",
                  fontWeight: "bold",
                }}
              >
                Fornecedor
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "5px",
                  border: "1px solid #ccc",
                  background: "white",
                }}
              >
                <option value="">Selecione...</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
                  </option>
                ))}
              </select>
              {suppliers.length === 0 && (
                <small style={{ color: "red" }}>
                  Nenhum fornecedor encontrado. Cadastre um antes.
                </small>
              )}
            </div>

            {/* Botão de Salvar */}
            <button
              type="submit"
              className="btn-pos"
              style={{
                marginTop: "20px",
                width: "100%",
                textAlign: "center",
                fontSize: "16px",
              }}
            >
              Salvar Produto
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
