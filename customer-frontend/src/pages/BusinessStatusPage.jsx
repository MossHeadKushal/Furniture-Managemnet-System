import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { fetchBusinessProfile, fetchBusinessStatus } from '../services/businessService';

export function BusinessStatusPage() {
  const [statusData, setStatusData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBusinessStatus()
      .then(async (status) => {
        setStatusData(status);
        if (status.hasRegistered) {
          const bp = await fetchBusinessProfile();
          setProfile(bp);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 font-body text-body-md text-on-surface-variant">
        Loading business status...
      </div>
    );
  }

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="w-full max-w-3xl mx-auto bg-surface-container-low border border-outline-variant rounded p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant">
          <div>
            <p className="font-label text-label-sm text-primary uppercase tracking-wider">
              B2B Verification
            </p>
            <h1 className="font-headline text-headline-md text-on-surface mt-1">
              Business Approval Status
            </h1>
          </div>
          {statusData?.approvalStatus && (
            <StatusBadge
              variant={
                statusData.approvalStatus === 'approved'
                  ? 'success'
                  : statusData.approvalStatus === 'rejected'
                    ? 'error'
                    : 'warning'
              }
            >
              {statusData.approvalStatus.toUpperCase()}
            </StatusBadge>
          )}
        </div>

        {!statusData?.hasRegistered ? (
          <div className="flex flex-col gap-4">
            <p className="font-body text-body-md text-on-surface-variant">
              You have not submitted a business registration yet.
            </p>
            <Link
              to="/business/register"
              className="w-fit px-5 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
            >
              Register Your Business
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {statusData.approvalStatus === 'pending' && (
              <div className="p-4 rounded bg-warning-container text-on-warning-container border border-outline-variant font-body text-body-sm">
                Your application is currently under review by a Swastik Interior administrator.
                Wholesale functionality will unlock once approved.
              </div>
            )}
            {statusData.approvalStatus === 'approved' && (
              <div className="p-4 rounded bg-success-container text-on-success-container border border-outline-variant font-body text-body-sm">
                Your business account is approved. You now have access to B2B wholesale pricing and
                trade ordering.
              </div>
            )}
            {statusData.approvalStatus === 'rejected' && (
              <div className="p-4 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
                Application rejected: {statusData.rejectionReason || 'Please contact support.'}
              </div>
            )}

            {profile && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-outline-variant font-body text-body-md">
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant block">
                    Business Name
                  </span>
                  <span>{profile.businessName}</span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant block">
                    Registration Number
                  </span>
                  <span className="font-mono text-mono-md">{profile.registrationNumber}</span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant block">
                    PAN Number
                  </span>
                  <span className="font-mono text-mono-md">{profile.panNumber}</span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant block">
                    Contact
                  </span>
                  <span>
                    {profile.contactName} ({profile.phone})
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="font-label text-label-sm text-on-surface-variant block">
                    Address
                  </span>
                  <span>{profile.businessAddress}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
