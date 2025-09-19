
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Users, Trophy, Zap, Globe, Shield, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import Hero from "@/components/Hero";
import FeatureGrid from "@/components/FeatureGrid";
import RaffleShowcase from "@/components/RaffleShowcase";
import StatsSection from "@/components/StatsSection";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      <Hero />
      <StatsSection />
      <FeatureGrid />
      <RaffleShowcase />
      <Footer />
    </div>
  );
};

export default Index;
