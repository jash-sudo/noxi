import { Panel } from '@blockstead/ui';
import { PublishGameForm } from '@/components/publish-game-form';
export default function CreateGame() {
  return (
    <Panel title="Publish a world">
      <p>Share a description of your original browser game or community world.</p>
      <PublishGameForm />
    </Panel>
  );
}
