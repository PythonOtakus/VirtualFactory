/** 跨组件共享当前正在拖拽的素材 ID（HTML5 dragover 阶段读不到 getData）。 */
let draggedAssetId: string | null = null;

export function setDraggedAssetId(id: string | null): void {
  draggedAssetId = id;
}

export function getDraggedAssetId(): string | null {
  return draggedAssetId;
}
