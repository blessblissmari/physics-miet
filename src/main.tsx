import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import App from "./App";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Projectile from "./sims/Projectile";
import Pendulum from "./sims/Pendulum";
import SpringPendulum from "./sims/SpringPendulum";
import CoupledPendula from "./sims/CoupledPendula";
import InclinedPlane from "./sims/InclinedPlane";
import Collision from "./sims/Collision";
import NewtonCradle from "./sims/NewtonCradle";
import CircularMotion from "./sims/CircularMotion";
import Lever from "./sims/Lever";
import Buoyancy from "./sims/Buoyancy";
import Interference from "./sims/Interference";
import Doppler from "./sims/Doppler";
import LorentzForce from "./sims/LorentzForce";
import Refraction from "./sims/Refraction";
import OhmsLaw from "./sims/OhmsLaw";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/projectile" element={<Projectile />} />
          <Route path="/pendulum" element={<Pendulum />} />
          <Route path="/spring-pendulum" element={<SpringPendulum />} />
          <Route path="/coupled-pendula" element={<CoupledPendula />} />
          <Route path="/inclined-plane" element={<InclinedPlane />} />
          <Route path="/collision" element={<Collision />} />
          <Route path="/newton-cradle" element={<NewtonCradle />} />
          <Route path="/circular-motion" element={<CircularMotion />} />
          <Route path="/lever" element={<Lever />} />
          <Route path="/buoyancy" element={<Buoyancy />} />
          <Route path="/interference" element={<Interference />} />
          <Route path="/doppler" element={<Doppler />} />
          <Route path="/lorentz-force" element={<LorentzForce />} />
          <Route path="/refraction" element={<Refraction />} />
          <Route path="/ohms-law" element={<OhmsLaw />} />
        </Route>
      </Routes>
    </HashRouter>
  </StrictMode>
);
export { App };
