import { useEffect, useState } from "react";
import { api } from "../services/api";
import { Link } from "react-router-dom";
import {
  DollarSign,
  ShoppingBag,
  Target,
  TrendingDown,
  Calendar,
} from "lucide-react";
import "../styles/POS.css";
import "../styles/Dashboard.css";

// --- CORREÇÃO DAS INTERFACES PARA BATER COM O SEU BACKEND ---
interface DashboardData {
  summary: {
    totalSales: number; // Antes era totalAmount
    totalCount: number; // Antes era count
  };
  salesChart: {
    // Antes estava dentro de 'charts'
    date: string;
    total: number;
  }[];
  monthlySales: {
    // Antes estava dentro de 'charts'
    month: string;
    total: number;
    count: number;
  }[];
  topProducts: {
    // Antes estava dentro de 'ranking'
    productName: string; // Antes era name
    quantitySold: number; // Antes era quantity
  }[];
  bottomProducts: {
    // Antes estava dentro de 'ranking'
    productName: string;
    quantitySold: number;
  }[];
}

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const response = await api.get("/dashboard");
        console.log("Dados recebidos:", response.data); // Ajuda a debugar
        setData(response.data);
      } catch (error) {
        console.error("Erro ao carregar dashboard", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading)
    return (
      <div
        className="dashboard-container"
        style={{ justifyContent: "center", alignItems: "center" }}
      >
        <h1>Carregando indicadores...</h1>
      </div>
    );

  if (!data)
    return <div>Erro ao carregar dados (Verifique o Console F12).</div>;

  // Cálculo seguro para o gráfico (evita erro se lista estiver vazia)
  const maxChartValue =
    data.salesChart.length > 0
      ? Math.max(...data.salesChart.map((d) => Number(d.total)))
      : 1;

  return (
    <div className="dashboard-container">
      {/* HEADER */}
      <header className="dashboard-header">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <h1>📊 Painel de Controle</h1>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <Link
            to="/products"
            className="btn-pos"
            style={{ backgroundColor: "#f39c12" }}
          >
            📦 Produtos
          </Link>

          <Link to="/pos" className="btn-pos">
            🛒 Abrir Caixa (PDV)
          </Link>
        </div>
      </header>

      <div className="dashboard-content">
        {/* 1. CARTÕES DE RESUMO */}
        <section className="summary-grid">
          <div className="card highlight">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <h3>Vendas Hoje</h3>
              <DollarSign size={24} color="#002b5c" />
            </div>
            <div className="value">
              {Number(data.summary.totalSales || 0).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
            </div>
            <small>{data.summary.totalCount} pedidos realizados</small>
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <h3>Ticket Médio</h3>
              <ShoppingBag size={24} color="#7f8c8d" />
            </div>
            <div className="value">
              {(data.summary.totalCount > 0
                ? data.summary.totalSales / data.summary.totalCount
                : 0
              ).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <h3>Meta do Dia</h3>
              <Target size={24} color="#27ae60" />
            </div>
            <div className="value" style={{ color: "#27ae60" }}>
              R$ 1.000,00
            </div>
            <small>
              Falta:{" "}
              {Math.max(
                0,
                1000 - Number(data.summary.totalSales)
              ).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </small>
          </div>
        </section>

        {/* 2. GRÁFICO E TOP PRODUTOS */}
        <section className="charts-grid">
          <div className="panel">
            <h2>Vendas - Últimos 7 Dias</h2>
            <div className="chart-container">
              {data.salesChart.map((day, index) => {
                const heightPercent = Math.round(
                  (Number(day.total) / maxChartValue) * 100
                );
                // Formata data (Ex: 2025-11-24 -> 24/11)
                const dateLabel = day.date
                  .split("-")
                  .slice(1)
                  .reverse()
                  .join("/");

                return (
                  <div key={index} className="bar-group">
                    <span className="bar-value">
                      R$ {Math.round(Number(day.total))}
                    </span>
                    <div
                      className="bar"
                      style={{ height: `${heightPercent}%` }}
                      title={`R$ ${day.total}`}
                    ></div>
                    <span className="bar-label">{dateLabel}</span>
                  </div>
                );
              })}
              {data.salesChart.length === 0 && <p>Sem vendas recentes</p>}
            </div>
          </div>

          <div className="panel">
            <h2>🏆 Top 5 Mais Vendidos</h2>
            <table className="simple-table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Qtd</th>
                </tr>
              </thead>
              <tbody>
                {data.topProducts.map((prod, i) => (
                  <tr key={i}>
                    <td>{prod.productName}</td>
                    <td style={{ fontWeight: "bold" }}>{prod.quantitySold}</td>
                  </tr>
                ))}
                {data.topProducts.length === 0 && (
                  <tr>
                    <td colSpan={2}>Sem dados</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. MENOS VENDIDOS E MENSAL */}
        <section className="charts-grid">
          <div className="panel">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "10px",
              }}
            >
              <TrendingDown size={20} color="#c0392b" />
              <h2 style={{ margin: 0, border: "none" }}>
                Produtos com Menor Saída
              </h2>
            </div>
            <table className="simple-table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Total Vendido</th>
                </tr>
              </thead>
              <tbody>
                {data.bottomProducts.map((prod, i) => (
                  <tr key={i}>
                    <td className="low-stock-item">{prod.productName}</td>
                    <td>{prod.quantitySold}</td>
                  </tr>
                ))}
                {data.bottomProducts.length === 0 && (
                  <tr>
                    <td colSpan={2}>Sem dados</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="panel">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "10px",
              }}
            >
              <Calendar size={20} color="#002b5c" />
              <h2 style={{ margin: 0, border: "none" }}>Histórico Mensal</h2>
            </div>
            <table className="simple-table">
              <thead>
                <tr>
                  <th>Mês</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {data.monthlySales.map((m, i) => (
                  <tr key={i}>
                    <td>{m.month}</td>
                    <td>
                      {Number(m.total).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </td>
                  </tr>
                ))}
                {data.monthlySales.length === 0 && (
                  <tr>
                    <td colSpan={2}>Sem dados</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
