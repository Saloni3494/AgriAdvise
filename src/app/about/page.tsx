'use client';

import { Building, Leaf, Target, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function AboutUsPage() {
    const heroImage = PlaceHolderImages.find((img) => img.id === 'hero-background');
  return (
    <div className="max-w-5xl mx-auto">
        <section className="text-center py-12 px-4">
            <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl lg:text-6xl">
            About AgriAdvise
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground max-w-2xl mx-auto">
            Innovating agriculture through technology to empower farmers and create a sustainable future.
            </p>
      </section>

      <section className="py-12">
        <div className="relative h-80 w-full overflow-hidden rounded-lg shadow-xl">
             {heroImage && (
              <Image
                src={heroImage.imageUrl}
                alt={heroImage.description}
                fill
                className="object-cover"
                data-ai-hint={heroImage.imageHint}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />
        </div>
      </section>

      <section className="py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-col items-center gap-2">
                <Target className="h-10 w-10 text-primary" />
                Our Mission
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                To provide farmers with accessible, data-driven tools that enhance crop yield, improve plant health, and promote sustainable farming practices.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-col items-center gap-2">
                <Building className="h-10 w-10 text-primary" />
                Our Vision
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                We envision a world where every farmer has the knowledge and technology to cultivate resilient crops and contribute to global food security.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-col items-center gap-2">
                <Users className="h-10 w-10 text-primary" />
                Our Team
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                A passionate group of agronomists, software engineers, and AI experts dedicated to revolutionizing the agricultural landscape.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="py-12 text-center bg-accent/30 rounded-lg px-4">
        <h2 className="text-3xl font-bold text-primary">Join Our Journey</h2>
        <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
          Together, let's cultivate a smarter, more sustainable future for agriculture.
        </p>
        <div className="mt-8 flex justify-center">
            <Leaf className="h-12 w-12 text-primary/80" />
        </div>
      </section>
    </div>
  );
}
