import TopBanner from "./components/TopBanner";
import NavigationBar from "./components/NavigationBar";
import Subscription from "./components/Subscription";
import PaginationNumberCursor from "./components/PaginationNumberCursor";

export default function HomePage() {
    return (
        <>
            <TopBanner />
            <NavigationBar />

            <PaginationNumberCursor/>

            <Subscription/>
        </>
    );
}
