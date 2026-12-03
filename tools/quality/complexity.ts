import ts from 'typescript';

export interface FunctionInfo {
  readonly name: string;
  readonly startLine: number;
  readonly endLine: number;
  readonly complexity: number;
}

const DECISION_KINDS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.IfStatement,
  ts.SyntaxKind.ConditionalExpression,
  ts.SyntaxKind.CaseClause,
  ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.CatchClause,
]);

const LOGICAL_OPERATORS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken,
  ts.SyntaxKind.BarBarEqualsToken,
  ts.SyntaxKind.QuestionQuestionEqualsToken,
]);

const FUNCTION_KINDS = new Set<ts.SyntaxKind>([
  ts.SyntaxKind.FunctionDeclaration,
  ts.SyntaxKind.FunctionExpression,
  ts.SyntaxKind.ArrowFunction,
  ts.SyntaxKind.MethodDeclaration,
  ts.SyntaxKind.Constructor,
  ts.SyntaxKind.GetAccessor,
  ts.SyntaxKind.SetAccessor,
]);

const isFunctionLike = (node: ts.Node): node is ts.FunctionLikeDeclaration => FUNCTION_KINDS.has(node.kind);

const isDecision = (node: ts.Node): boolean =>
  DECISION_KINDS.has(node.kind) ||
  (ts.isBinaryExpression(node) && LOGICAL_OPERATORS.has(node.operatorToken.kind));

const countDecisions = (node: ts.Node): number => {
  let total = 0;
  ts.forEachChild(node, (child) => {
    if (isFunctionLike(child)) {
      return;
    }
    total += (isDecision(child) ? 1 : 0) + countDecisions(child);
  });
  return total;
};

const ownName = (node: ts.FunctionLikeDeclaration): string | undefined => {
  if (ts.isConstructorDeclaration(node)) {
    return 'constructor';
  }
  if (node.name !== undefined) {
    return node.name.getText();
  }
  return ts.isVariableDeclaration(node.parent) ? node.parent.name.getText() : undefined;
};

const className = (node: ts.Node): string | undefined =>
  ts.isClassLike(node.parent) ? node.parent.name?.getText() : undefined;

const qualifiedName = (node: ts.FunctionLikeDeclaration, parent: string | undefined): string => {
  const own = ownName(node);
  if (own === undefined) {
    return parent === undefined ? '<anonymous>' : `${parent}:<anonymous>`;
  }
  const owner = className(node);
  return owner === undefined ? own : `${owner}.${own}`;
};

export const functionMetrics = (code: string, fileName: string): FunctionInfo[] => {
  const source = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true);
  const lineOf = (pos: number): number => source.getLineAndCharacterOfPosition(pos).line + 1;
  const found: FunctionInfo[] = [];
  const visit = (node: ts.Node, parent: string | undefined): void => {
    let scope = parent;
    if (isFunctionLike(node)) {
      scope = qualifiedName(node, parent);
      found.push({
        name: scope,
        startLine: lineOf(node.getStart(source)),
        endLine: lineOf(node.getEnd()),
        complexity: 1 + countDecisions(node),
      });
    }
    ts.forEachChild(node, (child) => {
      visit(child, scope);
    });
  };
  visit(source, undefined);
  return found;
};
