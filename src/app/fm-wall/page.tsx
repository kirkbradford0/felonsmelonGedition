import FMWallMessagingPage from "../../components/community/FMWallMessagingPage";
import { isFMWallMessagingEnabled } from "../../lib/fm-community/fm-community-config";

export default function FMWallPage() {
  return <FMWallMessagingPage enabled={isFMWallMessagingEnabled()} />;
}
