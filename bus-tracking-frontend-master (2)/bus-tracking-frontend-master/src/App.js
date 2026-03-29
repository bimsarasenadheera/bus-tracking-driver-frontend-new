import './App.css';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import PassengerRoutes from './modules/passenger/PassengerRoutes';
import DriverRoutes from './modules/driver/DriverRoutes';
import ModeRedirect from './shared/ModeRedirect';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/passenger/*" element={<PassengerRoutes />} />
          <Route path="/driver/*" element={<DriverRoutes />} />

          <Route path="/home" element={<ModeRedirect passengerPath="/passenger/home" driverPath="/driver/home" />} />
          <Route path="/tracking" element={<ModeRedirect passengerPath="/passenger/tracking" driverPath="/driver/tracking" />} />
          <Route path="/routes" element={<ModeRedirect passengerPath="/passenger/routes" driverPath="/driver/home" />} />
          <Route path="/schedule" element={<ModeRedirect passengerPath="/passenger/schedule" driverPath="/driver/home" />} />
          <Route path="/notifications" element={<ModeRedirect passengerPath="/passenger/notifications" driverPath="/driver/home" />} />
          <Route path="/profile" element={<ModeRedirect passengerPath="/passenger/home" driverPath="/driver/profile" />} />
          <Route path="/add-bus" element={<ModeRedirect passengerPath="/passenger/home" driverPath="/driver/add-bus" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
