// Admin core facade delegating to domain submodules in ./server_admin/*
import type { Express } from "express";
import type { ServerContext } from "./server_types.ts";
import { registerAdminStadiumsModule } from "./server_admin/stadiums.ts";
import { registerAdminRefereesModule } from "./server_admin/referees.ts";
import { registerAdminSeasonDrawModule } from "./server_admin/season_draw.ts";
import { registerAdminNationalFriendliesModule } from "./server_admin/national_friendlies.ts";
import { registerAdminClubLeagueModule } from "./server_admin/club_league_admin.ts";

export function registerAdminCoreModule(app: Express, __srvCtx: ServerContext) {
  registerAdminStadiumsModule(app, __srvCtx);
  registerAdminRefereesModule(app, __srvCtx);
  registerAdminSeasonDrawModule(app, __srvCtx);
  registerAdminNationalFriendliesModule(app, __srvCtx);
  registerAdminClubLeagueModule(app, __srvCtx);
}
