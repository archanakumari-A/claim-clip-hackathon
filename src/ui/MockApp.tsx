import { AppView } from "./App";
import { MOCK_ORBS, MOCK_SCREENS, useMockEngine } from "../engine/MOCK_ENGINE";
import { MockCapture } from "../capture/ui/MockCapture";

export default function MockApp() {
  const mock = useMockEngine();
  return <>
    <aside className="mock-toolbar" aria-label="Mock engine controls">
      <strong>MOCK_ENGINE · no camera, microphone or API</strong>
      <label>Screen <select value={mock.screen} onChange={event => mock.setScreen(event.target.value as typeof mock.screen)}>{MOCK_SCREENS.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
      <label>Orb <select value={mock.orb} onChange={event => mock.setOrb(event.target.value as typeof mock.orb)}>{MOCK_ORBS.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
      <label>Car <select value={mock.body} onChange={event => mock.setBody(event.target.value as typeof mock.body)}>{["sedan", "suv", "hatchback"].map(item => <option key={item} value={item}>{item}</option>)}</select></label>
      <label>Coverage <select value={mock.scene} onChange={event => mock.setScene(event.target.value as typeof mock.scene)}>{["initial", "missed", "progress", "complete"].map(item => <option key={item} value={item}>{item}</option>)}</select></label>
    </aside>
    <AppView engine={mock.engine} mockCapture={<MockCapture mock={mock} />} />
  </>;
}
