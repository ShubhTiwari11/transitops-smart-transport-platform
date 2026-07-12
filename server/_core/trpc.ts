import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

// Fleet Manager (admin) procedure
export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== 'FleetManager') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);

// Role-based procedure factories
export const fleetManagerProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.role !== 'FleetManager') {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only Fleet Managers can access this" });
    }
    return next({ ctx: { ...ctx, user: ctx.user } });
  }),
);

export const safetyOfficerProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;
    if (!ctx.user || !['FleetManager', 'SafetyOfficer'].includes(ctx.user.role)) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only Fleet Managers and Safety Officers can access this" });
    }
    return next({ ctx: { ...ctx, user: ctx.user } });
  }),
);

export const financialAnalystProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;
    if (!ctx.user || !['FleetManager', 'FinancialAnalyst'].includes(ctx.user.role)) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only Fleet Managers and Financial Analysts can access this" });
    }
    return next({ ctx: { ...ctx, user: ctx.user } });
  }),
);
