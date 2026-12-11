/** Wraps a public catalogue/marketplace page shown inside the workspace: globals.css (.hub-in-app) drops the
 *  public-site gutters and turns the full-bleed hero into a rounded card that fits beside the sidebar. */
export function InAppHub({ children }: { children: React.ReactNode }) {
  return <div className="hub-in-app">{children}</div>;
}
