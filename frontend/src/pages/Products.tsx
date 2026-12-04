import { useEffect, useState } from "react";
import { api } from "../services/api";
import { Link } from "react-router-dom";
import { Plus, Trash2, Edit } from "lucide-react";
import "../styles/Dashboard.css"; // Reutilizando estilos do dashboard

interface Product {
  id: string;
  name: string;
  category: { name: string };
  supplier: { name: string };
}

export function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    try {
      const response = await api.get("/products");
      setProducts(response.data);
    } catch (error) {
      console.error("Erro ao carregar produtos:", error);
      alert("Erro ao carregar produtos");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Tem certeza que deseja excluir este produto?")) return;

    try {
      // Implemente a rota DELETE /products/:id no backend se ainda não tiver
      // await api.delete(`/products/${id}`);
      alert("Funcionalidade de excluir pendente no backend!");
    } catch (error) {
      console.error("Erro ao excluir produto:", error);
      alert("Erro ao excluir.");
    }
  }
  async function handlepostEdit(id: string) {
    // Implementar navegação para a página de edição
    alert("Funcionalidade de editar pendente!");
  }

  if (loading) return <div style={{ padding: 20 }}>Carregando...</div>;

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>📦 Cadastro de Produtos</h1>
        <div style={{ display: "flex", gap: "10px" }}>
          <Link to="/products/new" className="btn-pos">
            <Plus size={18} style={{ marginRight: 5 }} /> Novo Produto
          </Link>
          <Link
            to="/dashboard"
            className="btn-pos"
            style={{ backgroundColor: "#7f8c8d" }}
          >
            Voltar
          </Link>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="panel">
          <table className="simple-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Categoria</th>
                <th>Fornecedor</th>
                <th style={{ textAlign: "center" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.category?.name || "-"}</td>
                  <td>{product.supplier?.name || "-"}</td>
                  <td style={{ textAlign: "center" }}>
                    <button
                      onClick={() => handlepostEdit(product.id)}
                      style={{
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        color: "#f39c12",
                        marginRight: 10,
                      }}
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      style={{
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        color: "#c0392b",
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: 20 }}>
                    Nenhum produto cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
