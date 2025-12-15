"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  addEdge,
  Background,
  BaseEdge,
  Connection,
  Controls,
  Edge,
  EdgeLabelRenderer,
  EdgeProps,
  getBezierPath,
  Handle,
  MiniMap,
  Node,
  NodeProps,
  NodeTypes,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  CheckCircle2,
  Edit2,
  Flag,
  Play,
  Plus,
  Trash2,
  X
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export interface FlowBlock {
  id: string;
  title: string;
  description: string;
  informationGoals: string[];
}

export interface FlowConfig {
  blocks: FlowBlock[];
  edges: { source: string; target: string }[];
}

export interface InformationBlockData extends Record<string, unknown> {
  title: string;
  description: string;
  informationGoals: string[];
  onEdit?: () => void;
}

export type InformationBlockNodeType = Node<
  InformationBlockData,
  "informationBlock"
>;
export type StartNodeType = Node<Record<string, never>, "start">;
export type FinishNodeType = Node<Record<string, never>, "finish">;

export type AppNode = InformationBlockNodeType | StartNodeType | FinishNodeType;

interface Props {
  initialFlow?: FlowConfig;
  onFlowChange: (flow: FlowConfig) => void;
}

// Custom Edge Component
const CustomEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
}: EdgeProps) => {
  const { setEdges } = useReactFlow();
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const onEdgeClick = () => {
    setEdges((edges) => edges.filter((edge) => edge.id !== id));
  };

  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          strokeWidth: 3,
          stroke: selected ? "var(--primary)" : "#b1b1b7",
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            fontSize: 12,
            pointerEvents: "all",
          }}
          className={`nodrag nopan transition-opacity duration-200 ${
            selected ? "opacity-100" : "opacity-0 hover:opacity-100"
          }`}
        >
          <button
            className="w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform cursor-pointer"
            onClick={onEdgeClick}
            aria-label="Delete edge"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

// Custom node component for information blocks
const InformationBlockNode = ({
  data,
  selected,
}: NodeProps<InformationBlockNodeType>) => {
  return (
    <div
      className={`px-5 py-4 shadow-sm rounded-xl bg-card border-2 min-w-[240px] transition-all duration-200 group
      ${
        selected
          ? "border-primary ring-2 ring-primary/20 shadow-md"
          : "border-border hover:border-primary/50"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 !bg-muted-foreground group-hover:!bg-primary transition-colors"
      />
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <Edit2 className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-semibold text-card-foreground leading-none mb-1">
              {data.title}
            </div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
              Step
            </div>
          </div>
        </div>
        <button
          onClick={data.onEdit}
          className="p-1.5 hover:bg-accent hover:text-accent-foreground rounded-md transition-colors opacity-0 group-hover:opacity-100"
        >
          <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>

      {data.description && (
        <div className="text-xs text-muted-foreground mb-3 leading-relaxed border-t border-border pt-3 mt-2">
          {data.description}
        </div>
      )}

      {data.informationGoals && data.informationGoals.length > 0 && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-2 py-1.5 rounded-md">
          <CheckCircle2 className="w-3 h-3 text-primary" />
          <span className="font-medium">
            {data.informationGoals.length} goal
            {data.informationGoals.length !== 1 ? "s" : ""}
          </span>
        </div>
      )}
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 !bg-muted-foreground group-hover:!bg-primary transition-colors"
      />
    </div>
  );
};

// Start node
const StartNode = () => {
  return (
    <div className="group relative">
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary/80 shadow-lg flex items-center justify-center border-4 border-white dark:border-gray-950 ring-2 ring-primary/20 transition-transform hover:scale-105">
        <Play className="w-6 h-6 text-primary-foreground fill-current ml-1" />
      </div>
      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-xs font-bold text-muted-foreground uppercase tracking-widest">
        Start
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 !bg-primary !border-2 !border-white"
      />
    </div>
  );
};

// Finish node
const FinishNode = () => {
  return (
    <div className="group relative">
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 !bg-destructive !border-2 !border-white"
      />
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-destructive to-destructive/80 shadow-lg flex items-center justify-center border-4 border-white dark:border-gray-950 ring-2 ring-destructive/20 transition-transform hover:scale-105">
        <Flag className="w-6 h-6 text-destructive-foreground fill-current" />
      </div>
      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-xs font-bold text-muted-foreground uppercase tracking-widest">
        Finish
      </div>
    </div>
  );
};

const nodeTypes: NodeTypes = {
  start: StartNode,
  finish: FinishNode,
  informationBlock: InformationBlockNode,
};

const edgeTypes = {
  custom: CustomEdge,
};

const FlowBuilder: React.FC<Props> = ({ initialFlow, onFlowChange }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>([
    { id: "start", type: "start", position: { x: 250, y: 50 }, data: {} },
    { id: "finish", type: "finish", position: { x: 250, y: 400 }, data: {} },
  ]);

  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [editingBlock, setEditingBlock] = useState<FlowBlock | null>(null);
  const [blockForm, setBlockForm] = useState({
    title: "",
    description: "",
    informationGoals: "",
  });
  const [isInitialized, setIsInitialized] = useState(false);
  const lastNotifiedFlow = useRef<string>("");

  // Initialize from saved flow
  useEffect(() => {
    if (initialFlow && !isInitialized) {
      const handleEditBlockClosure = (block: FlowBlock) => {
        setEditingBlock(block);
        setBlockForm({
          title: block.title,
          description: block.description,
          informationGoals: block.informationGoals.join("\n"),
        });
      };

      const flowNodes: AppNode[] = [
        { id: "start", type: "start", position: { x: 250, y: 50 }, data: {} },
      ];

      initialFlow.blocks.forEach((block, index) => {
        flowNodes.push({
          id: block.id,
          type: "informationBlock",
          position: { x: 250, y: 150 + index * 100 },
          data: {
            ...block,
            onEdit: () => handleEditBlockClosure(block),
          },
        });
      });

      flowNodes.push({
        id: "finish",
        type: "finish",
        position: { x: 250, y: 150 + initialFlow.blocks.length * 100 + 100 },
        data: {},
      });

      setNodes(flowNodes);

      const flowEdges: Edge[] = initialFlow.edges.map((edge) => ({
        id: `${edge.source}-${edge.target}`,
        source: edge.source,
        target: edge.target,
        type: "custom",
      }));

      setEdges(flowEdges);
      setIsInitialized(true);
    }
  }, [initialFlow, isInitialized, setNodes, setEdges]);

  // Notify parent of changes whenever nodes or edges change
  useEffect(() => {
    if (isInitialized) {
      const blocks: FlowBlock[] = nodes
        .filter(
          (node): node is InformationBlockNodeType =>
            node.type === "informationBlock"
        )
        .map((node) => ({
          id: node.id,
          title: node.data.title,
          description: node.data.description,
          informationGoals: node.data.informationGoals || [],
        }));

      const flowEdges = edges.map((edge) => ({
        source: edge.source,
        target: edge.target,
      }));

      const newFlow = { blocks, edges: flowEdges };
      const currentFlowStr = JSON.stringify(newFlow);

      // Only notify if there's an actual change (comparing to last notified state)
      if (currentFlowStr !== lastNotifiedFlow.current) {
        lastNotifiedFlow.current = currentFlowStr;
        onFlowChange(newFlow);
      }
    }
  }, [nodes, edges, isInitialized, onFlowChange]);

  const onConnect = useCallback(
    (params: Connection | Edge) => {
      setEdges((eds) => addEdge({ ...params, type: "custom" }, eds));
    },
    [setEdges]
  );

  const handleEditBlock = (block: FlowBlock) => {
    setEditingBlock(block);
    setBlockForm({
      title: block.title,
      description: block.description,
      informationGoals: block.informationGoals.join("\n"),
    });
  };

  const handleAddBlock = () => {
    if (!blockForm.title.trim()) return;

    const newBlock: FlowBlock = {
      id: `block-${Date.now()}`,
      title: blockForm.title,
      description: blockForm.description,
      informationGoals: blockForm.informationGoals
        .split("\n")
        .map((g) => g.trim())
        .filter((g) => g.length > 0),
    };

    const newNode: InformationBlockNodeType = {
      id: newBlock.id,
      type: "informationBlock",
      position: { x: 250, y: 150 + nodes.length * 80 },
      data: {
        ...newBlock,
        onEdit: () => handleEditBlock(newBlock),
      },
    };

    setNodes((nds) => [...nds, newNode]);
    setBlockForm({ title: "", description: "", informationGoals: "" });
    setEditingBlock(null);
  };

  const handleUpdateBlock = () => {
    if (!editingBlock || !blockForm.title.trim()) return;

    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === editingBlock.id && node.type === "informationBlock") {
          return {
            ...node,
            data: {
              ...node.data,
              title: blockForm.title,
              description: blockForm.description,
              informationGoals: blockForm.informationGoals
                .split("\n")
                .map((g) => g.trim())
                .filter((g) => g.length > 0),
              onEdit: () =>
                handleEditBlock({
                  id: editingBlock.id,
                  title: blockForm.title,
                  description: blockForm.description,
                  informationGoals: blockForm.informationGoals
                    .split("\n")
                    .map((g) => g.trim())
                    .filter((g) => g.length > 0),
                }),
            },
          };
        }
        return node;
      })
    );

    setBlockForm({ title: "", description: "", informationGoals: "" });
    setEditingBlock(null);
  };

  const handleDeleteBlock = (blockId: string) => {
    setNodes((nds) => nds.filter((node) => node.id !== blockId));
    setEdges((eds) =>
      eds.filter((edge) => edge.source !== blockId && edge.target !== blockId)
    );
  };

  return (
    <div
      className="grid grid-cols-3 gap-4"
      style={{ height: "70vh", minHeight: "500px", maxHeight: "700px" }}
    >
      {/* Flow Canvas */}
      <div className="col-span-2 border rounded-lg overflow-hidden bg-muted/20">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          defaultEdgeOptions={{ type: "custom" }}
        >
          <Controls />
          <MiniMap />
          <Background gap={12} size={1} />
        </ReactFlow>
      </div>

      {/* Block Editor Panel */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {editingBlock ? "Edit Block" : "Add Information Block"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="blockTitle">Block Title</Label>
              <Input
                id="blockTitle"
                value={blockForm.title}
                onChange={(e) =>
                  setBlockForm({ ...blockForm, title: e.target.value })
                }
                placeholder="e.g., Business Basics"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="blockDescription">Description</Label>
              <Textarea
                id="blockDescription"
                value={blockForm.description}
                onChange={(e) =>
                  setBlockForm({ ...blockForm, description: e.target.value })
                }
                placeholder="What is this stage about?"
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="informationGoals">Information Goals</Label>
              <p className="text-xs text-muted-foreground">
                One goal per line. The AI will prioritize gathering this
                information.
              </p>
              <Textarea
                id="informationGoals"
                value={blockForm.informationGoals}
                onChange={(e) =>
                  setBlockForm({
                    ...blockForm,
                    informationGoals: e.target.value,
                  })
                }
                placeholder="Company name&#10;Industry&#10;Annual revenue"
                rows={4}
              />
            </div>

            <div className="flex gap-2">
              {editingBlock ? (
                <>
                  <Button
                    onClick={handleUpdateBlock}
                    className="flex-1"
                    disabled={!blockForm.title.trim()}
                  >
                    Update Block
                  </Button>
                  <Button
                    onClick={() => {
                      setEditingBlock(null);
                      setBlockForm({
                        title: "",
                        description: "",
                        informationGoals: "",
                      });
                    }}
                    variant="outline"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      if (editingBlock) {
                        handleDeleteBlock(editingBlock.id);
                        setEditingBlock(null);
                        setBlockForm({
                          title: "",
                          description: "",
                          informationGoals: "",
                        });
                      }
                    }}
                    variant="destructive"
                    size="icon"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </>
              ) : (
                <Button
                  onClick={handleAddBlock}
                  className="w-full"
                  disabled={!blockForm.title.trim()}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Block
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Usage Instructions</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-2">
            <p>1. Add blocks to define stages of your onboarding flow</p>
            <p>
              2. Connect blocks by dragging from one node's handle to another
            </p>
            <p>3. The AI will follow this sequence when generating questions</p>
            <p>
              4. Each block's information goals guide what the AI asks about
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FlowBuilder;
