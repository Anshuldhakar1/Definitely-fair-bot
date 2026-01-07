/* =========================================================
   ABSTRACT SYNTAX TREE
   ========================================================= */

export interface RollExpressionNode {
  terms: TermNode[];
}

export type TermNode =
  | DiceTermNode
  | NumberTermNode;

export interface DiceTermNode {
  kind: "dice";
  operator: "+" | "-";
  dice: DiceNode;
}

export interface NumberTermNode {
  kind: "number";
  operator: "+" | "-";
  value: number;
}

/* ---------- Dice ---------- */

export interface DiceNode {
  count: number;
  sides: number;
  modifiers: DiceModifierNode[];
}

export type DiceModifierNode =
  | SelectorNode
  | OperationNode
  | SugarNode;

export interface SelectorNode {
  kind: "selector";
  selector: "kh" | "kl" | "dh" | "dl";
  count: number;
}

export interface OperationNode {
  kind: "operation";
  operator: "r" | "ro" | "!";
  condition?: ConditionNode;
}

export interface SugarNode {
  kind: "sugar";
  name: "adv" | "dis";
}

export interface ConditionNode {
  comparator: ">" | ">=" | "<" | "<=" | "=" | "!=";
  value: number;
}
