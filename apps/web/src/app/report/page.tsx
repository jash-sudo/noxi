import { Panel } from '@blockstead/ui';
import { ApiForm } from '@/components/forms';
export default async function Report({
  searchParams,
}: {
  searchParams: Promise<{ gameId?: string; itemId?: string; commentId?: string }>;
}) {
  const params = await searchParams;
  const candidate: Record<string, string> = {};
  if (params.gameId) candidate.gameId = params.gameId;
  else if (params.itemId) candidate.itemId = params.itemId;
  else if (params.commentId) candidate.commentId = params.commentId;
  return (
    <Panel title="Report a concern">
      <p>Reports are reviewed by the moderation team. Include a clear description.</p>
      <ApiForm
        endpoint="/api/report"
        fixed={candidate}
        fields={[
          { name: 'reason', label: 'What happened?', type: 'textarea' },
          ...(!Object.keys(candidate).length
            ? [
                { name: 'gameId', label: 'Game ID (optional)', required: false },
                { name: 'itemId', label: 'Catalog item ID (optional)', required: false },
                { name: 'commentId', label: 'Comment ID (optional)', required: false },
              ]
            : []),
        ]}
      />
    </Panel>
  );
}
