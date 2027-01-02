import React, { useState } from 'react';
import { useTranslation } from '@/context/TranslationContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Assignment } from '@/types/assignment';
import { Car as CarType } from '@/types/car';
import { Calendar, Clock, MapPin, Car, Users, UserCheck, Pencil, MessageSquare, Files, Image, FileText, ChevronDown, ChevronUp, Download, Loader2, FileImage, FolderDown, Navigation } from 'lucide-react';
import { assignmentTypeInfo } from '@/components/Planner/Board/assignmentType';
import { fullAddress, navigationUrl } from '@/lib/navigation';
import AssignmentMessagesPanel from '@/components/Assignment/AssignmentMessagesPanel';
import AssignmentFilesPanel from '@/components/Assignment/AssignmentFilesPanel';
import StatusTimeline from '@/components/Dashboard/StatusTimeline';
import RelatedAssignmentsSection from '@/components/Assignment/RelatedAssignmentsSection';
import { useAssignmentFiles } from '@/hooks/assignment/useAssignmentFiles';
import { useAssignmentMessages } from '@/hooks/assignment/useAssignmentMessages';
import { useDepartment } from '@/context/DepartmentContext';
import { usePermissions } from '@/context/AuthContext';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from '@/components/ui/drawer';
import CaseNumber from '@/components/shared/CaseNumber';
import { useIsMobile } from '@/hooks/use-mobile';
 
 interface AssignmentDetailsDialogProps {
   assignment: Assignment | null;
   isOpen: boolean;
   onClose: () => void;
   cars: CarType[];
   onEdit?: (assignment: Assignment) => void;
   /** All assignment IDs in the same case series (multi-day bookings).
    *  When provided, chat & files are shared across all days of the series. */
   siblingAssignmentIds?: string[];
 }
 
 const AssignmentDetailsDialog: React.FC<AssignmentDetailsDialogProps> = ({
   assignment,
   isOpen,
   onClose,
   cars,
   onEdit,
   siblingAssignmentIds
 }) => {
  const { t, currentLanguage } = useTranslation();
  const { isChatEnabled, isFilesEnabled, selectedDepartmentId } = useDepartment();
  const { canEdit } = usePermissions();
  const [showFiles, setShowFiles] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  
  // Get assigned employee IDs for messaging - compute before hooks
  const assignedEmployeeIds = assignment?.assignedEmployees?.map(e => e.id) 
    || assignment?.employees 
    || [];
  
  // ALL hooks must be called before any conditional return
  const { imageCount, documentCount, files, downloadAll, generateImagePdfWithComments } = useAssignmentFiles(assignment?.id || null, siblingAssignmentIds);
  const { messages, exportMessages } = useAssignmentMessages(
    assignment?.id || null,
    assignment?.title,
    assignedEmployeeIds,
    assignment?.responsibleUserId,
    siblingAssignmentIds
  );

  const isMobile = useIsMobile();

  // Safe to return early after all hooks are called
  if (!assignment) return null;

  // Handler with loading animation for messages export
  const handleExport = async () => {
    setIsExporting(true);
    try {
      exportMessages();
      await new Promise(resolve => setTimeout(resolve, 800));
    } finally {
      setIsExporting(false);
    }
  };

  // Handler with loading animation for PDF generation
  const handleGeneratePdf = async () => {
    setGeneratingPdf(true);
    try {
      await generateImagePdfWithComments(assignment?.title);
    } finally {
      setGeneratingPdf(false);
    }
  };
 
   // Helper to get car names from IDs
   const getCarNames = (): string[] => {
     const carNames: string[] = [];
     if (assignment.cars && Array.isArray(assignment.cars) && assignment.cars.length > 0) {
       assignment.cars.forEach((carId: string) => {
         if (carId) {
           const car = cars.find(c => c.id === carId);
           if (car) {
             carNames.push(car.name);
           }
         }
       });
     } else if (assignment.car) {
       if (typeof assignment.car === 'string') {
         const car = cars.find(c => c.id === assignment.car);
         if (car) {
           carNames.push(car.name);
         }
       } else if (typeof assignment.car === 'object' && assignment.car.name) {
         carNames.push(assignment.car.name);
       }
     }
     return carNames;
   };
 
   const formatDate = (dateString: string) => {
     return new Date(dateString).toLocaleDateString(
       currentLanguage === 'da' ? 'da-DK' : 'en-GB',
       { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
     );
   };
 
   const carNames = getCarNames();
 
   const Root = (isMobile ? Drawer : Dialog) as React.ComponentType<{ open: boolean; onOpenChange: (open: boolean) => void; children?: React.ReactNode }>;
   const Content = (isMobile ? DrawerContent : DialogContent) as React.ComponentType<{ className?: string; children?: React.ReactNode }>;
   const Header = (isMobile ? DrawerHeader : DialogHeader) as React.ComponentType<{ className?: string; children?: React.ReactNode }>;
   const Title = (isMobile ? DrawerTitle : DialogTitle) as React.ComponentType<{ className?: string; children?: React.ReactNode }>;
   const Desc = (isMobile ? DrawerDescription : DialogDescription) as React.ComponentType<{ className?: string; children?: React.ReactNode }>;

   const { Icon: TypeIcon, key: typeKey } = assignmentTypeInfo(assignment.type);
   const address = fullAddress(assignment);
   const isDa = currentLanguage !== 'en';

   return (
     <Root open={isOpen} onOpenChange={(o: boolean) => { if (!o) onClose(); }}>
       <Content className={isMobile ? 'max-h-[92dvh] flex flex-col p-0' : `${isChatEnabled ? 'max-w-5xl' : 'max-w-3xl'} max-h-[95dvh] flex flex-col p-0`}>
        <Header className="facet-task-hero facet-flow shrink-0 border-b px-4 pb-4 pt-4 text-left sm:px-8 sm:pb-6 sm:pt-7">
            <div className="flex items-center gap-2 pr-12">
              <span className="facet-chip" aria-hidden><TypeIcon className="h-4 w-4" /></span>
              <span className="text-xs font-bold uppercase tracking-[0.04em]">{t(typeKey)}</span>
              <Badge variant={assignment.published ? "default" : "secondary"} className="ml-1">
                {assignment.published ? t('planner.published') : t('planner.notPublished')}
              </Badge>
              <CaseNumber value={assignment.case_number} className="ml-auto hidden font-mono text-xs sm:inline" />
            </div>
            <p className="text-sm font-medium">
              <span className="font-mono text-[15px] tabular-nums">{assignment.fromTime.substring(0, 5)}–{assignment.toTime.substring(0, 5)}</span> · {formatDate(assignment.date)}
            </p>
            <Title className="font-display text-2xl font-bold leading-tight tracking-tight break-words sm:text-[1.75rem]">
              {assignment.title || assignment.location}
            </Title>
            {address && (
              <p className="flex items-start gap-2 text-sm font-medium">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span className="break-words">{address}</span>
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {address && (
                <Button asChild className="facet-field-btn min-h-11 flex-1 sm:flex-none">
                  <a href={navigationUrl(address)} target="_blank" rel="noopener noreferrer">
                    <Navigation className="h-5 w-5" aria-hidden />{isDa ? 'Naviger' : 'Navigate'}
                  </a>
                </Button>
              )}
              {onEdit && canEdit && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    onEdit(assignment);
                    onClose();
                  }}
                  className="facet-field-btn min-h-11 flex-1 sm:flex-none"
                >
                  <Pencil className="h-4 w-4" aria-hidden />
                  {t('common.edit')}
                </Button>
              )}
            </div>
           <Desc className="sr-only mt-1">
             {t('planner.assignmentDetails')}
           </Desc>
         </Header>
 
        {/* Main content: 2-column layout */}
         <div data-vaul-no-drag className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y flex flex-col max-h-[calc(92dvh-7rem)] lg:flex-row lg:items-start lg:max-h-[calc(95dvh-8rem)]">
          {/* Left column: Details — scrolls together with the dialog body so the expanded files section is always reachable */}
           <div className={`h-auto flex-shrink-0 lg:flex-1 lg:flex-shrink ${isChatEnabled ? 'lg:w-3/5 lg:border-r' : ''} flex flex-col`}>
             <div>
                <div className="facet-flow p-4 sm:p-8 space-y-6">
                {assignment.case_number && (
                  <div className="sm:hidden"><CaseNumber value={assignment.case_number} className="font-mono text-xs" /></div>
                )}

                {/* Assignment Details Section - Cars, Employees, Responsible (shown FIRST before description on mobile) */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                     {t('planner.assignmentDetails') || 'Opgave detaljer'}
                   </h4>
                    <div className="grid gap-4">
                    {/* Cars */}
                     {carNames.length > 0 && (
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/40">
                         <Car className="h-4 w-4 text-muted-foreground" />
                         <div className="flex items-center flex-wrap gap-2 text-sm">
                           <span className="font-medium text-foreground">{t('planner.car')}:</span>
                           {carNames.map((carName, index) => (
                             <Badge key={index} variant="outline" className="text-xs font-normal">
                               {carName}
                             </Badge>
                           ))}
                         </div>
                       </div>
                     )}

                     {/* Responsible User */}
                     {assignment.responsibleUser && (
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/40">
                         <UserCheck className="h-4 w-4 text-muted-foreground" />
                         <div className="text-sm">
                           <span className="font-medium text-foreground">{t('planner.responsibleUser')}: </span>
                           <span className="text-foreground">{assignment.responsibleUser.name}</span>
                         </div>
                       </div>
                     )}

                     {/* Assigned Employees */}
                     {((assignment.assignedEmployees && assignment.assignedEmployees.length > 0) || (assignment.employees && assignment.employees.length > 0)) && (
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/40">
                         <Users className="h-4 w-4 text-muted-foreground" />
                         <div className="flex items-center flex-wrap gap-2 text-sm">
                           <span className="font-medium text-foreground">{t('planner.employees')}:</span>
                           {assignment.assignedEmployees && assignment.assignedEmployees.length > 0 ? (
                             assignment.assignedEmployees.map((employee) => (
                               <Badge key={employee.id} variant="outline" className="text-xs font-normal">
                                 {employee.name}
                               </Badge>
                             ))
                           ) : assignment.employees && assignment.employees.length > 0 ? (
                             assignment.employees.map((employee, index) => (
                               <Badge key={index} variant="outline" className="text-xs font-normal">
                                 {employee}
                               </Badge>
                             ))
                           ) : null}
                         </div>
                       </div>
                     )}
                   </div>
                 </div>

                  <Separator className="my-2" />

                   {/* Description - shown after details */}
                   {assignment.description && (
                      <div className="space-y-2.5 pb-4 flex-shrink-0">
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('planner.description')}</h4>
                       <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap break-words">{assignment.description}</p>
                     </div>
                   )}

                  {assignment.description && <Separator className="my-2" />}

                {/* Date and Time Section */}
                 <div className="space-y-4">
                   <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t('planner.dateAndTime') || 'Dato og tid'}
                  </h4>
                   <div className="grid gap-4">
                     <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/40">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div className="text-sm">
                        <span className="font-medium text-foreground">{t('planner.date')}: </span>
                        <span className="text-foreground">{formatDate(assignment.date)}</span>
                      </div>
                    </div>
                    
                     <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/40">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <div className="text-sm">
                        <span className="font-medium text-foreground">{t('planner.time')}: </span>
                        <span className="text-foreground tabular-nums">{assignment.fromTime.substring(0, 5)} – {assignment.toTime.substring(0, 5)}</span>
                      </div>
                    </div>
                   </div>
                </div>

                 <StatusTimeline assignmentId={assignment.id} />

                 <RelatedAssignmentsSection id={assignment.id} date={assignment.date} title={assignment.title || ''}
                   location={assignment.location || ''} description={assignment.description}
                   departmentId={assignment.departmentId ?? selectedDepartmentId} exclude={siblingAssignmentIds} />
               </div>

               {/* Files section - collapsible at the bottom of left column (inside scroll area) */}
               {isFilesEnabled && (
                 <div className="border-t bg-muted/20">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-4 sm:px-8 py-4 gap-3">
                    <button
                      onClick={() => setShowFiles(!showFiles)}
                      className="flex items-center gap-2 text-sm font-medium hover:opacity-70 transition-opacity"
                    >
                      <Files className="h-4 w-4 text-primary shrink-0" />
                      {t('planner.tabs.files')}
                      {(imageCount > 0 || documentCount > 0) && (
                        <span className="text-muted-foreground">
                          ({imageCount > 0 && <><Image className="h-3 w-3 inline mr-0.5" />{imageCount}</>}
                          {imageCount > 0 && documentCount > 0 && ' • '}
                          {documentCount > 0 && <><FileText className="h-3 w-3 inline mr-0.5" />{documentCount}</>})
                        </span>
                      )}
                      {showFiles ? <ChevronDown className="h-4 w-4 ml-1" /> : <ChevronUp className="h-4 w-4 ml-1" />}
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {imageCount > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleGeneratePdf}
                          disabled={generatingPdf}
                          className="h-8 text-primary hover:text-primary hover:bg-primary/10"
                        >
                          {generatingPdf ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                              <span className="hidden sm:inline">{t('planner.files.generatingPdf')}</span>
                              <span className="sm:hidden">...</span>
                            </>
                          ) : (
                            <>
                              <FileImage className="h-4 w-4 mr-1.5" />
                              <span className="hidden sm:inline">{t('planner.files.downloadAsPdf')}</span>
                              <span className="sm:hidden">PDF</span>
                            </>
                          )}
                        </Button>
                      )}
                      {files.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={downloadAll}
                          className="h-8 text-primary hover:text-primary hover:bg-primary/10"
                        >
                          <FolderDown className="h-4 w-4 mr-1.5" />
                          <span className="hidden sm:inline">{t('planner.files.downloadAll')}</span>
                          <span className="sm:hidden">Alle</span>
                        </Button>
                      )}
                    </div>
                  </div>
                   {showFiles && (
                     <div className="px-4 sm:px-8 pb-6">
                     <AssignmentFilesPanel
                       assignmentId={assignment.id}
                       assignmentTitle={assignment.title || assignment.case_number || undefined}
                       hideHeader={true}
                       siblingAssignmentIds={siblingAssignmentIds}
                     />
                   </div>
                 )}
               </div>
               )}
             </div>
           </div>

          {/* Right column: Messages sidebar */}
          {isChatEnabled && (
           <div className="lg:w-2/5 flex flex-col relative min-h-[300px] max-h-[50dvh] lg:sticky lg:top-0 lg:h-[calc(95dvh-8rem)] lg:max-h-none overflow-hidden border-t lg:border-t-0 bg-muted/20">
             <div className="px-3 sm:px-5 py-4 border-b bg-card">
               <div className="flex items-center justify-between">
                 <div className="flex items-center gap-2.5 text-sm font-semibold">
                   <MessageSquare className="h-4 w-4 text-primary" />
                   {t('planner.tabs.messages')}
                 </div>
                 {messages.length > 0 && (
                   <Button 
                     variant="ghost" 
                     size="sm" 
                     onClick={handleExport}
                     disabled={isExporting}
                     className="h-8 text-primary hover:text-primary hover:bg-primary/10 disabled:opacity-70"
                   >
                     {isExporting ? (
                       <>
                         <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                         <span className="hidden sm:inline">{t('planner.messages.exporting')}</span>
                         <span className="sm:hidden">...</span>
                       </>
                     ) : (
                       <>
                         <Download className="h-4 w-4 mr-1.5" />
                         <span className="hidden sm:inline">{t('planner.messages.exportMessages')}</span>
                         <span className="sm:hidden">Eksport</span>
                       </>
                     )}
                   </Button>
                 )}
               </div>
             </div>
             <div className="flex-1 min-h-0 px-1">
              <AssignmentMessagesPanel
                assignmentId={assignment.id}
                assignmentTitle={assignment.title}
                assignedEmployeeIds={assignedEmployeeIds}
                responsibleUserId={assignment.responsibleUserId}
                siblingAssignmentIds={siblingAssignmentIds}
              />
            </div>
           </div>
          )}
        </div>
       </Content>
     </Root>
   );
 };
 
 export default AssignmentDetailsDialog;