import { Component, type ReactNode } from "react";
import { PageHead } from "./Browse";

interface Props {
  /** A new value, such as the next page's address, tries the children again. */
  resetKey: string;
  /** The whole site is inside, so the message stands without a header and needs a main element of its own. */
  outermost?: boolean;
  children: ReactNode;
}

interface State {
  key: string;
  failed: boolean;
}

/**
 * What a visitor sees when a page throws: a message and two ways on, where React would leave an empty page.
 * The browser's console still has the error. The builder is a plain link, so it loads the site afresh.
 */
function BrokenPage() {
  return (
    <div className="page" role="alert">
      <PageHead
        title="This page broke"
        lede="Something went wrong while showing it. Reloading usually fixes it, especially if the site was updated while you had it open."
      />
      <div className="entity__actions">
        <button type="button" className="button" data-variant="primary" onClick={() => window.location.reload()}>
          Reload the page
        </button>
        <a className="button" href="/">
          Open the builder
        </a>
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { key: this.props.resetKey, failed: false };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  static getDerivedStateFromProps({ resetKey }: Props, { key }: State): State | null {
    return resetKey === key ? null : { key: resetKey, failed: false };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (!this.props.outermost) return <BrokenPage />;
    return (
      <main className="site-main">
        <BrokenPage />
      </main>
    );
  }
}
