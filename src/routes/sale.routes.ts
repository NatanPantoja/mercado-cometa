import { Router } from "express";
import { ensureAuthenticated } from "../middlewares/auth.middleware";
import { SaleController } from "../controllers/sale.controller";
import { ensureAdmin } from "../middlewares/ensureAdmin.middleware";

const saleRoutes = Router();

saleRoutes.use(ensureAuthenticated);

saleRoutes.get("/", SaleController.findAll);
saleRoutes.post("/", SaleController.create);
saleRoutes.get("/my-summary", SaleController.getMySummary);
saleRoutes.delete("/:id", ensureAdmin, SaleController.cancel);

export { saleRoutes };
