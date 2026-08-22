import { useState, useMemo } from 'react';
import styled from 'styled-components';
import { menuItems } from '../../data/bomData';
import { calculateBOM } from './calculateBOM';

/* ─── Styled Components ─── */

const Container = styled.div`
  max-width: 800px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing.lg};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    padding: ${({ theme }) => theme.spacing.sm};
  }
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.xl};
  color: ${({ theme }) => theme.colors.textPrimary};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  font-weight: 600;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    font-size: ${({ theme }) => theme.fontSizes.lg};
    margin-bottom: ${({ theme }) => theme.spacing.sm};
  }
`;

const Controls = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  align-items: end;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing.sm};
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  flex: 1;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 100%;
  }
`;

const Label = styled.label`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-weight: 500;
`;

const Select = styled.select`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ theme }) => theme.colors.surface};
  font-size: ${({ theme }) => theme.fontSizes.base};
  color: ${({ theme }) => theme.colors.textPrimary};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 100%;
  }

  &:focus {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -1px;
  }
`;

const NumberInput = styled.input`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: ${({ theme }) => theme.fontSizes.base};
  color: ${({ theme }) => theme.colors.textPrimary};
  width: 140px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 100%;
  }

  &:focus {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -1px;
  }
`;

const SummaryCard = styled.div`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  box-shadow: ${({ theme }) => theme.shadows.sm};
`;

const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.xs} 0;

  & + & {
    border-top: 1px solid ${({ theme }) => theme.colors.border};
  }
`;

const SummaryLabel = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const SummaryValue = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: 600;
  color: ${({ $level, theme }) =>
    $level === 'good' ? theme.colors.success :
    $level === 'warning' ? theme.colors.warning :
    theme.colors.error};
`;

const TreeContainer = styled.div`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => theme.spacing.md};
  box-shadow: ${({ theme }) => theme.shadows.sm};
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
`;

const TreeNode = styled.div`
  padding-left: ${({ $depth }) => $depth * 24}px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    padding-left: ${({ $depth }) => $depth * 16}px;
  }
`;

const TreeNodeRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ $depth, theme }) =>
    $depth === 0 ? theme.colors.neutral[100] : 'transparent'};
  margin-bottom: 2px;
  gap: ${({ theme }) => theme.spacing.sm};

  &:hover {
    background: ${({ theme }) => theme.colors.neutral[50]};
  }
`;

const NodeName = styled.span`
  font-size: ${({ $depth, theme }) =>
    $depth === 0 ? theme.fontSizes.base : theme.fontSizes.md};
  font-weight: ${({ $depth }) => ($depth === 0 ? 600 : 400)};
  color: ${({ $type, theme }) =>
    $type === 'subRecipe' ? theme.colors.primary : theme.colors.textPrimary};
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
`;

const NodeBadge = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  background: ${({ $type, theme }) =>
    $type === 'subRecipe' ? theme.colors.primaryLight : theme.colors.successLight};
  color: ${({ $type, theme }) =>
    $type === 'subRecipe' ? theme.colors.primaryDark : theme.colors.successDark};
  padding: 1px 6px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-weight: 500;
  flex-shrink: 0;
`;

const NodeValues = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  white-space: nowrap;
  flex-shrink: 0;
`;

const ErrorBanner = styled.div`
  background: ${({ theme }) => theme.colors.errorLight}22;
  border: 1px solid ${({ theme }) => theme.colors.error};
  color: ${({ theme }) => theme.colors.errorDark};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  font-size: ${({ theme }) => theme.fontSizes.md};
`;

const EmptyState = styled.div`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.md};
  text-align: center;
  padding: ${({ theme }) => theme.spacing.xl};
`;

/* ─── Tree Renderer ─── */

function BOMTreeNode({ node, depth = 0 }) {
  return (
    <>
      <TreeNode $depth={depth}>
        <TreeNodeRow $depth={depth}>
          <NodeName $depth={depth} $type={node.type}>
            {node.name}
            {node.type === 'subRecipe' && <NodeBadge $type="subRecipe">Sub</NodeBadge>}
            {node.type === 'rawMaterial' && <NodeBadge $type="rawMaterial">RM</NodeBadge>}
          </NodeName>
          <NodeValues>
            {node.totalQuantity} {node.unit} &mdash; ${node.totalCost.toFixed(2)}
          </NodeValues>
        </TreeNodeRow>
      </TreeNode>
      {node.children.map((child, i) => (
        <BOMTreeNode key={`${child.name}-${i}`} node={child} depth={depth + 1} />
      ))}
    </>
  );
}

BOMTreeNode.propTypes = {
  node: (props) => {
    if (!props.node || typeof props.node.name !== 'string') return new Error('node.name is required');
    if (!Array.isArray(props.node.children)) return new Error('node.children must be an array');
    return null;
  },
  depth: (props) => {
    if (typeof props.depth !== 'number') return new Error('depth must be a number');
    return null;
  },
};

/* ─── Helpers ─── */

function getCostLevel(pct) {
  if (pct < 30) return 'good';
  if (pct <= 40) return 'warning';
  return 'error';
}

/* ─── Main Component ─── */

export default function RecipeCalculator() {
  const [selectedId, setSelectedId] = useState(menuItems[0]?.id ?? '');
  const [batchSize, setBatchSize] = useState(menuItems[0]?.baseBatchSize ?? 1);

  const selectedMenuItem = useMemo(
    () => menuItems.find((m) => m.id === selectedId),
    [selectedId]
  );

  const { result, error } = useMemo(() => {
    if (!selectedMenuItem) return { result: null, error: null };
    try {
      return { result: calculateBOM(selectedMenuItem, batchSize), error: null };
    } catch (err) {
      return { result: null, error: err.message };
    }
  }, [selectedMenuItem, batchSize]);

  const handleItemChange = (e) => {
    const id = e.target.value;
    setSelectedId(id);
    const item = menuItems.find((m) => m.id === id);
    if (item) setBatchSize(item.baseBatchSize);
  };

  return (
    <Container>
      <Title>Recipe BOM Calculator</Title>

      <Controls>
        <Field>
          <Label htmlFor="menu-item-select">Menu Item</Label>
          <Select id="menu-item-select" value={selectedId} onChange={handleItemChange}>
            {menuItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field>
          <Label htmlFor="batch-size">Batch Size (kg)</Label>
          <NumberInput
            id="batch-size"
            type="number"
            min="0.1"
            step="0.5"
            value={batchSize}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (!isNaN(val) && val > 0) setBatchSize(val);
            }}
          />
        </Field>
      </Controls>

      {error && <ErrorBanner>Error: {error}</ErrorBanner>}

      {result && !error && (
        <>
          <SummaryCard>
            <SummaryRow>
              <SummaryLabel>Total Food Cost</SummaryLabel>
              <SummaryValue>${result.grandTotalCost.toFixed(2)}</SummaryValue>
            </SummaryRow>
            <SummaryRow>
              <SummaryLabel>Food Cost %</SummaryLabel>
              <SummaryValue $level={getCostLevel(result.foodCostPercentage)}>
                {result.foodCostPercentage.toFixed(1)}%
              </SummaryValue>
            </SummaryRow>
          </SummaryCard>

          <TreeContainer>
            <BOMTreeNode node={result.tree} depth={0} />
          </TreeContainer>
        </>
      )}

      {!result && !error && <EmptyState>Select a menu item to calculate.</EmptyState>}
    </Container>
  );
}
