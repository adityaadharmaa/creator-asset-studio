'use client';

import React from 'react';
import { StickmanPose } from '@/types/pola-nalar';

interface StickmanCanvasProps {
  pose: StickmanPose;
  svgRef: React.RefObject<SVGSVGElement | null>;
  showGuides?: boolean;
}

function degToRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function computeLimb(
  startX: number,
  startY: number,
  upperDeg: number,
  lowerDeg: number,
  upperLen: number,
  lowerLen: number
) {
  const uRad = degToRad(upperDeg);
  const jointX = startX + Math.sin(uRad) * upperLen;
  const jointY = startY + Math.cos(uRad) * upperLen;

  const lRad = degToRad(upperDeg + lowerDeg);
  const endX = jointX + Math.sin(lRad) * lowerLen;
  const endY = jointY + Math.cos(lRad) * lowerLen;

  return { jointX, jointY, endX, endY };
}

export default function StickmanCanvas({
  pose,
  svgRef,
  showGuides = true,
}: StickmanCanvasProps) {
  const hipX = 300;
  const hipY = 465;
  const torsoLen = 148;
  const torsoRad = degToRad(pose.torsoLean);

  const neckX = hipX + Math.sin(torsoRad) * torsoLen;
  const neckY = hipY - Math.cos(torsoRad) * torsoLen;

  const shoulderX = hipX + Math.sin(torsoRad) * (torsoLen - 18);
  const shoulderY = hipY - Math.cos(torsoRad) * (torsoLen - 18);

  const headX = neckX + Math.sin(torsoRad) * pose.headRadius;
  const headY = neckY - Math.cos(torsoRad) * pose.headRadius;

  const leftArm = computeLimb(
    shoulderX,
    shoulderY,
    pose.torsoLean + pose.leftShoulder,
    pose.leftElbow,
    92,
    88
  );

  const rightArm = computeLimb(
    shoulderX,
    shoulderY,
    pose.torsoLean + pose.rightShoulder,
    pose.rightElbow,
    92,
    88
  );

  const leftLeg = computeLimb(hipX, hipY, pose.leftHip, pose.leftKnee, 112, 112);
  const rightLeg = computeLimb(
    hipX,
    hipY,
    pose.rightHip,
    pose.rightKnee,
    112,
    112
  );

  const s = pose.strokeColor;
  const sw = pose.strokeWidth;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 760"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full max-h-[600px] select-none"
    >
      {showGuides && (
        <g opacity="0.22" stroke={s} strokeWidth="1.5" strokeDasharray="6 6" fill="none">
          <rect x="40" y="30" width="520" height="700" rx="16" />
          <line x1="300" y1="30" x2="300" y2="730" />
          <line x1="40" y1="690" x2="560" y2="690" />
        </g>
      )}

      <ellipse cx="300" cy="692" rx="78" ry="10" fill={s} opacity="0.12" />

      <g
        id="stickman-character"
        stroke={s}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <polyline
          points={`${hipX},${hipY} ${leftLeg.jointX},${leftLeg.jointY} ${leftLeg.endX},${leftLeg.endY}`}
        />
        <polyline
          points={`${hipX},${hipY} ${rightLeg.jointX},${rightLeg.jointY} ${rightLeg.endX},${rightLeg.endY}`}
        />

        <line x1={hipX} y1={hipY} x2={neckX} y2={neckY} />

        <polyline
          points={`${shoulderX},${shoulderY} ${leftArm.jointX},${leftArm.jointY} ${leftArm.endX},${leftArm.endY}`}
        />
        <polyline
          points={`${shoulderX},${shoulderY} ${rightArm.jointX},${rightArm.jointY} ${rightArm.endX},${rightArm.endY}`}
        />

        <g transform={`translate(${headX}, ${headY}) rotate(${pose.headTilt})`}>
          <circle cx={0} cy={0} r={pose.headRadius} fill="#FFFFFF" stroke={s} strokeWidth={sw} />

          <g id="eyes">
            <ellipse
              cx={-36}
              cy={-8}
              rx={16}
              ry={pose.expression === 'sedih' ? 16 : 23}
              fill="#FFFFFF"
              stroke="#181818"
              strokeWidth={4.5}
            />
            <circle
              cx={-36 + pose.pupilX}
              cy={-8 + pose.pupilY}
              r={pose.expression === 'terkejut' ? 5 : 7.5}
              fill="#181818"
              stroke="none"
            />

            <ellipse
              cx={36}
              cy={-8}
              rx={16}
              ry={pose.expression === 'sedih' ? 16 : 23}
              fill="#FFFFFF"
              stroke="#181818"
              strokeWidth={4.5}
            />
            <circle
              cx={36 + pose.pupilX}
              cy={-8 + pose.pupilY}
              r={pose.expression === 'terkejut' ? 5 : 7.5}
              fill="#181818"
              stroke="none"
            />
          </g>

          <g id="expression-features" stroke="#181818" strokeWidth={5}>
            {pose.expression === 'netral' && (
              <>
                <line x1={-54} y1={-42} x2={-18} y2={-42} />
                <line x1={18} y1={-42} x2={54} y2={-42} />
                <path d="M -22 46 Q 0 52 22 46" />
              </>
            )}

            {pose.expression === 'overthinking' && (
              <>
                <path d="M -54 -40 Q -36 -50 -18 -38" />
                <path d="M 18 -46 Q 36 -56 54 -44" />
                <path d="M -28 48 Q -14 40 0 48 Q 14 56 28 48" />
                <path
                  d="M 78 -72 C 92 -86, 106 -64, 92 -56 C 80 -50, 98 -38, 108 -48"
                  strokeWidth={3.5}
                />
              </>
            )}

            {pose.expression === 'bingung' && (
              <>
                <path d="M -54 -40 L -18 -40" />
                <path d="M 18 -54 Q 36 -64 54 -50" />
                <path d="M -22 50 Q 0 42 24 54" />
              </>
            )}

            {pose.expression === 'cemas' && (
              <>
                <line x1={-54} y1={-36} x2={-18} y2={-48} />
                <line x1={18} y1={-48} x2={54} y2={-36} />
                <path d="M -26 54 Q 0 38 26 54" />
                <path
                  d="M -78 -24 Q -86 -8 -78 -2 Q -70 -8 -78 -24 Z"
                  fill="#38BDF8"
                  stroke="#181818"
                  strokeWidth={3}
                />
              </>
            )}

            {pose.expression === 'terkejut' && (
              <>
                <path d="M -54 -50 Q -36 -64 -18 -50" />
                <path d="M 18 -50 Q 36 -64 54 -50" />
                <ellipse cx={0} cy={52} rx={14} ry={18} fill="#181818" />
              </>
            )}

            {pose.expression === 'sedih' && (
              <>
                <line x1={-54} y1={-34} x2={-18} y2={-44} />
                <line x1={18} y1={-44} x2={54} y2={-34} />
                <path d="M -24 56 Q 0 42 24 56" />
              </>
            )}

            {pose.expression === 'aha_moment' && (
              <>
                <path d="M -54 -48 Q -36 -60 -18 -48" />
                <path d="M 18 -48 Q 36 -60 54 -48" />
                <path d="M -30 42 Q 0 70 30 42 Z" fill="#181818" />
                <line x1={0} y1={-152} x2={0} y2={-174} stroke={s} strokeWidth={5} />
                <line x1={-34} y1={-144} x2={-48} y2={-162} stroke={s} strokeWidth={5} />
                <line x1={34} y1={-144} x2={48} y2={-162} stroke={s} strokeWidth={5} />
              </>
            )}
          </g>
        </g>
      </g>
    </svg>
  );
}
