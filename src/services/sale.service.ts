import { z } from "zod";
import { createSaleSchema } from "../schemas/sale.schema";
import { prisma } from "../config/prisma";

type SaleCreateData = z.infer<typeof createSaleSchema>;

export const SaleService = {
  async create(data: SaleCreateData, userId: string) {
    // Iniciamos uma transação GIGANTE. Se qualquer coisa der errado (estoque insuficiente),
    // o banco desfaz tudo e nada é salvo.
    return prisma.$transaction(async (tx) => {
      let saleTotal = 0;

      // 1. Criar o cabeçalho da Venda (ainda sem total, atualizaremos no fim)
      const sale = await tx.sale.create({
        data: {
          userId: userId,
          paymentMethod: data.paymentMethod,
          total: 0,
          status: "COMPLETED",
        },
      });

      // 2. Processar cada item do carrinho
      for (const item of data.items) {
        // A. Buscar a variante e seu estoque total atual
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
        });

        if (!variant)
          throw new Error(`Produto ${item.variantId} não encontrado.`);

        if (variant.stock < item.quantity) {
          throw new Error(
            `Estoque insuficiente para ${variant.name}. Disponível: ${variant.stock}`
          );
        }

        // B. Buscar Lotes disponíveis (FIFO - Vencimento mais próximo primeiro)
        const lots = await tx.lot.findMany({
          where: {
            variantId: item.variantId,
            quantity: { gt: 0 }, // Apenas lotes com saldo
          },
          orderBy: { expirationDate: "asc" }, // <--- O SEGREDO DO FIFO ESTÁ AQUI
        });

        let quantityToDeduct = item.quantity;
        let itemTotal = 0;

        // C. Loop para consumir os lotes
        for (const lot of lots) {
          if (quantityToDeduct <= 0) break;

          // Quanto vamos tirar desse lote específico?
          // Se o lote tem 10 e preciso de 3, tiro 3.
          // Se o lote tem 2 e preciso de 5, tiro 2 e procuro o resto no próximo.
          const quantityTakenFromLot = Math.min(lot.quantity, quantityToDeduct);

          // Atualizar Lote
          await tx.lot.update({
            where: { id: lot.id },
            data: { quantity: { decrement: quantityTakenFromLot } },
          });

          // Criar Item da Venda vinculado a ESSE lote específico
          // Salvamos o preço do momento da venda (histórico)
          const priceAtSale = Number(variant.price);
          const costAtSale = Number(lot.costPrice); // Custo real daquele lote

          await tx.saleItem.create({
            data: {
              saleId: sale.id,
              variantId: variant.id,
              lotId: lot.id,
              quantity: quantityTakenFromLot,
              unitPrice: priceAtSale,
              costPrice: costAtSale,
            },
          });

          // Contabilidade
          quantityToDeduct -= quantityTakenFromLot;
          itemTotal += quantityTakenFromLot * priceAtSale;
        }

        // D. Atualizar estoque total da Variante (Soma simples)
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { stock: { decrement: item.quantity } },
        });

        saleTotal += itemTotal;
      }

      // 3. Atualizar o total final da venda e troco
      const change = data.amountPaid ? data.amountPaid - saleTotal : 0;

      const finalSale = await tx.sale.update({
        where: { id: sale.id },
        data: {
          total: saleTotal,
          amountPaid: data.amountPaid || saleTotal,
          change: change,
        },
        include: { items: true },
      });

      return finalSale;
    });
  },

  // RESUMO DO CAIXA DO USUÁRIO
  async getUserDailySummary(userId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const sales = await prisma.sale.findMany({
      where: {
        userId: userId,
        createdAt: { gte: startOfDay, lte: endOfDay },
        status: "COMPLETED",
      },
    });

    let totalCash = 0;
    let totalCredit = 0;
    let totalDebit = 0;
    let totalPix = 0;

    for (const sale of sales) {
      const valor = Number(sale.total);
      if (sale.paymentMethod === "CASH") totalCash += valor;
      if (sale.paymentMethod === "CREDIT_CARD") totalCredit += valor;
      if (sale.paymentMethod === "DEBIT_CARD") totalDebit += valor;
      if (sale.paymentMethod === "PIX") totalPix += valor;
    }

    const totalGeneral = totalCash + totalCredit + totalDebit + totalPix;

    return {
      date: startOfDay,
      totalSales: sales.length,
      summary: {
        totalCash: totalCash.toFixed(2),
        totalCredit: totalCredit.toFixed(2),
        totalDebit: totalDebit.toFixed(2),
        totalPix: totalPix.toFixed(2),
        totalGeneral: totalGeneral.toFixed(2),
      },
    };
  },

  // CANCELA A VENDA E RESTAURA O ESTOQUE
  async cancelSale(saleId: string) {
    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: { items: true },
    });

    if (!sale) throw new Error("Venda não encontrada.");
    if (sale.status === "CANCELED")
      throw new Error("Esta venda já foi cancelada.");

    await prisma.$transaction(async (tx) => {
      for (const item of sale.items) {
        // Devolve ao lote
        await tx.lot.update({
          where: { id: item.lotId },
          data: { quantity: { increment: item.quantity } },
        });

        // Devolve ao produto
        await tx.product.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }

      // Marca como cancelada
      await tx.sale.update({
        where: { id: saleId },
        data: { status: "CANCELED" },
      });
    });

    return { message: "Venda cancelada e estoque estornado com sucesso." };
  },

  async findAll() {
    return prisma.sale.findMany({
      include: { user: { select: { name: true } }, items: true },
      orderBy: { createdAt: "desc" },
    });
  },
};
