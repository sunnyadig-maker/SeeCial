# SeeCial

A Real-Time AI Companion for Socioemotional Awareness and Navigation for Visually Impaired Persons.

## Features

- **Real-Time Depth Sensing** - ToF sensor measures object distance up to 3m
- **Bone-Conduction Audio** - Preserves environmental hearing while delivering spatial cues
- **Emotion Recognition** - Analyzes facial expressions using Plutchik's emotion wheel
- **Offline-First** - All safety-critical functions operate without internet
- **Lightweight Wearable** - Clips onto standard glasses frames

## Live Demo

The website includes a live emotion detection demo using Google Gemini Vision API.

## Deployment

This project is deployed on Vercel. To deploy your own:

1. Fork this repository
2. Import to Vercel
3. Add environment variable: `GOOGLE_CLOUD_API_KEY` (your Google AI Studio API key)
4. Deploy

## Environment Variables

| Variable | Description |
|----------|-------------|
| `GOOGLE_CLOUD_API_KEY` | Google Gemini API key from [AI Studio](https://aistudio.google.com/apikey) |

## Author

Sanjay Adig, CHS, Indianapolis

## License

All rights reserved.
