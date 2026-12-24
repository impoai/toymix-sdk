export interface BattleWallet { balance: number; }
export interface BattleUpgrade {
  id: string;
  label: string;
  cost?: number;
  can_choose?: () => boolean;
  apply?: () => boolean | void;
}
export class UpgradePanel extends Control {
  chosen: Signal;
  options: BattleUpgrade[];
  locked: boolean;
  row_height: number;
  wallet: BattleWallet | null;
  set_options(options: BattleUpgrade[], wallet?: BattleWallet | null): void;
  choose(id: string): boolean;
}
