'use strict';

const translations = {
  en: {
    language: 'Language', studentPortal: 'Student portal', welcome: 'Welcome back',
    signInPrompt: 'Sign in to view your grades and complete course surveys.',
    accountType: 'Account type', student: 'Student', administrator: 'Administrator',
    email: 'Email', password: 'Password', signIn: 'Sign in', noAccount: 'New to the portal?',
    register: 'Create a student account', workspace: 'Workspace', overview: 'Overview',
    grades: 'Current-term grades', survey: 'Course survey', history: 'My responses',
    profile: 'CV & profile', teacherRatings: 'Teacher ratings', signOut: 'Sign out',
    yourCampus: 'Your campus, at a glance', hello: 'Hello',
    overviewBlurb: 'Check your term progress and share feedback with your teachers.',
    term: 'Current term', viewGrades: 'View grades', pendingFeedback: 'Pending feedback',
    rateTeachers: 'Rate your teachers', responsesSent: 'Responses sent',
    viewHistory: 'View response history', quickLook: 'Quick look', courseProgress: 'Course progress',
    allGrades: 'All grades', sampleGradesNote: 'Grades shown are randomized sample data for this local demo.',
    currentTerm: 'Current term', gradesTitle: 'Your grades',
    gradesIntro: 'A snapshot of your course progress this term.', yourVoice: 'Your voice matters',
    surveyTitle: 'Rate a course and teacher',
    surveyIntro: 'Share one response per subject for the current term. Your name is not shown with results.',
    subject: 'Subject', rating: 'Your rating', needsWork: 'Needs improvement',
    excellent: 'Excellent', optionalComment: 'Comment (optional)',
    commentPlaceholder: 'Share constructive feedback', submitRating: 'Submit rating',
    historyTitle: 'Your survey responses',
    historyIntro: 'Review the course feedback you have submitted.', accountDetails: 'Account details',
    profileTitle: 'CV & student profile',
    profileIntro: 'Your registration details and CV are kept in this private section.',
    adminOnly: 'Administrator view', adminTitle: 'Teacher ratings',
    adminIntro: 'Aggregated and anonymous feedback for each teacher and subject.',
    universityName: 'Khazar University', backToSignIn: 'Back to sign in', newStudent: 'New student',
    createAccount: 'Create your account', registrationIntro: 'Register to access your current-term grades and course surveys.',
    firstName: 'First name', surname: 'Surname', passwordHint: 'Use at least 8 characters.',
    choose: 'Choose…', gender: 'Gender', female: 'Female', male: 'Male', other: 'Other',
    country: 'Country', azerbaijan: 'Azerbaijan', turkey: 'Turkey', germany: 'Germany',
    uk: 'United Kingdom', usa: 'United States', primaryCourse: 'Primary course',
    webDevelopment: 'Web Development', oop: 'Object-Oriented Programming',
    databases: 'Database Systems', networks: 'Computer Networks', ai: 'Artificial Intelligence',
    hobbies: 'Hobbies', coding: 'Coding', gaming: 'Gaming', reading: 'Reading',
    design: 'Design', sports: 'Sports', music: 'Music', electives: 'Electives',
    interfaceDesign: 'Interface Design', cloudSystems: 'Cloud Systems',
    securityBasics: 'Security Basics', cvFile: 'CV document (PDF, DOC, DOCX · max 5 MB)',
    cvPrivacy: 'Your CV is private and can only be viewed by you.',
    noGrades: 'No grades are available yet.', sample: 'Sample',
    teacher: 'Teacher', rateThisSubject: 'Rate this subject', rated: 'Rated',
    notRated: 'Not yet rated', noSurveys: 'You have not submitted any course feedback yet.',
    noRatings: 'No teacher ratings are available.', averageRating: 'Average rating',
    responses: 'responses', signInFailed: 'Sign in failed.', registrationFailed: 'Registration failed.',
    ratingFailed: 'Could not submit your rating.', ratingSaved: 'Your rating has been recorded.',
    alreadyRated: 'You have already rated this subject for the current term.',
    loadingFailed: 'Could not load this section. Please try again.',
    profileLoadFailed: 'Could not load your profile.', cvDownload: 'View / download my CV',
    profileEmail: 'Email', countryLabel: 'Country', primaryCourseLabel: 'Primary course',
    hobbiesLabel: 'Hobbies', electivesLabel: 'Electives', registered: 'Registered',
    noComment: 'No comment', comments: 'Student comments', yes: 'Yes',
    cvTypeError: 'Only PDF, DOC or DOCX files are allowed.',
    cvSizeError: 'The CV must be 5 MB or smaller.',
    responsePrivacy: 'Feedback is shared with administrators without student names.',
    course_web_dev: 'Web Development', course_oop: 'Object-Oriented Programming',
    course_databases: 'Database Systems', course_networks: 'Computer Networks',
    course_ai: 'Artificial Intelligence', course_ui_ux: 'Interface Design',
    fallTerm: 'Fall 2026', rate: 'Rate', ratedForTerm: 'Rated for this term',
    chooseSubject: 'Choose a subject',
    studentGrades: 'Student grades', studentGradesTitle: 'Student grades',
    studentGradesIntro: 'Current-term subjects, assigned teachers, and grades for every registered student.',
    grade: 'Grade', notGenerated: 'Not generated',
    missingGradeNote: 'Students without a generated grade are listed as “Not generated”. Grades are randomized sample data for this local demo.',
  },
  az: {
    language: 'Dil', studentPortal: 'Tələbə portalı', welcome: 'Xoş gəlmisiniz',
    signInPrompt: 'Qiymətlərinizə baxmaq və fənn sorğularını doldurmaq üçün daxil olun.',
    accountType: 'Hesab növü', student: 'Tələbə', administrator: 'Administrator',
    email: 'E-poçt', password: 'Şifrə', signIn: 'Daxil ol', noAccount: 'Portalda yenisiniz?',
    register: 'Tələbə hesabı yaradın', workspace: 'İş sahəsi', overview: 'Ümumi baxış',
    grades: 'Cari semestrin qiymətləri', survey: 'Fənn sorğusu', history: 'Cavablarım',
    profile: 'CV və profil', teacherRatings: 'Müəllim rəyləri', signOut: 'Çıxış',
    yourCampus: 'Universitetinizə ümumi baxış', hello: 'Salam',
    overviewBlurb: 'Semestr irəliləyişinizi izləyin və müəllimlərinizə rəy bildirin.',
    term: 'Cari semestr', viewGrades: 'Qiymətlərə bax', pendingFeedback: 'Gözləyən rəylər',
    rateTeachers: 'Müəllimləri qiymətləndir', responsesSent: 'Göndərilən cavablar',
    viewHistory: 'Cavab tarixçəsi', quickLook: 'Qısa baxış', courseProgress: 'Fənn irəliləyişi',
    allGrades: 'Bütün qiymətlər', sampleGradesNote: 'Bu yerli demo üçün göstərilən qiymətlər təsadüfi nümunə məlumatlardır.',
    currentTerm: 'Cari semestr', gradesTitle: 'Qiymətləriniz',
    gradesIntro: 'Bu semestr üzrə fənn nəticələriniz.', yourVoice: 'Fikriniz önəmlidir',
    surveyTitle: 'Fənni və müəllimi qiymətləndirin',
    surveyIntro: 'Cari semestrdə hər fənn üçün bir cavab göndərin. Nəticələrdə adınız göstərilmir.',
    subject: 'Fənn', rating: 'Qiymətiniz', needsWork: 'Təkmilləşdirilməlidir',
    excellent: 'Əla', optionalComment: 'Şərh (istəyə görə)',
    commentPlaceholder: 'Faydalı rəyinizi bölüşün', submitRating: 'Rəyi göndər',
    historyTitle: 'Sorğu cavablarınız', historyIntro: 'Göndərdiyiniz fənn rəylərinə baxın.',
    accountDetails: 'Hesab məlumatları', profileTitle: 'CV və tələbə profili',
    profileIntro: 'Qeydiyyat məlumatlarınız və CV-niz bu şəxsi bölmədə saxlanılır.',
    adminOnly: 'Administrator bölməsi', adminTitle: 'Müəllim rəyləri',
    adminIntro: 'Hər müəllim və fənn üzrə ümumiləşdirilmiş, anonim rəylər.',
    universityName: 'Xəzər Universiteti', backToSignIn: 'Girişə qayıt', newStudent: 'Yeni tələbə',
    createAccount: 'Hesab yaradın', registrationIntro: 'Cari semestrin qiymətlərinə və fənn sorğularına giriş üçün qeydiyyatdan keçin.',
    firstName: 'Ad', surname: 'Soyad', passwordHint: 'Ən azı 8 simvol istifadə edin.',
    choose: 'Seçin…', gender: 'Cins', female: 'Qadın', male: 'Kişi', other: 'Digər',
    country: 'Ölkə', azerbaijan: 'Azərbaycan', turkey: 'Türkiyə', germany: 'Almaniya',
    uk: 'Birləşmiş Krallıq', usa: 'Amerika Birləşmiş Ştatları', primaryCourse: 'Əsas fənn',
    webDevelopment: 'Veb proqramlaşdırma', oop: 'Obyekt yönümlü proqramlaşdırma',
    databases: 'Verilənlər bazası sistemləri', networks: 'Kompüter şəbəkələri',
    ai: 'Süni intellekt', hobbies: 'Maraqlar', coding: 'Proqramlaşdırma', gaming: 'Oyunlar',
    reading: 'Oxu', design: 'Dizayn', sports: 'İdman', music: 'Musiqi', electives: 'Seçmə fənlər',
    interfaceDesign: 'İnterfeys dizaynı', cloudSystems: 'Bulud sistemləri',
    securityBasics: 'İnformasiya təhlükəsizliyi', cvFile: 'CV sənədi (PDF, DOC, DOCX · maks. 5 MB)',
    cvPrivacy: 'CV-niz məxfidir və yalnız sizin tərəfinizdən açılır.',
    noGrades: 'Hələ qiymət yoxdur.', sample: 'Nümunə', teacher: 'Müəllim',
    rateThisSubject: 'Bu fənni qiymətləndir', rated: 'Qiymətləndirilib',
    notRated: 'Hələ qiymətləndirilməyib', noSurveys: 'Hələ fənn rəyi göndərməmisiniz.',
    noRatings: 'Müəllim rəyi yoxdur.', averageRating: 'Orta qiymət',
    responses: 'cavab', signInFailed: 'Giriş alınmadı.', registrationFailed: 'Qeydiyyat alınmadı.',
    ratingFailed: 'Rəy göndərilə bilmədi.', ratingSaved: 'Rəyiniz qeydə alındı.',
    alreadyRated: 'Bu semestrdə bu fənni artıq qiymətləndirmisiniz.',
    loadingFailed: 'Bölməni yükləmək mümkün olmadı. Yenidən cəhd edin.',
    profileLoadFailed: 'Profil yüklənə bilmədi.', cvDownload: 'CV-yə bax / yüklə',
    profileEmail: 'E-poçt', countryLabel: 'Ölkə', primaryCourseLabel: 'Əsas fənn',
    hobbiesLabel: 'Maraqlar', electivesLabel: 'Seçmə fənlər', registered: 'Qeydiyyat tarixi',
    noComment: 'Şərh yoxdur', comments: 'Tələbə şərhləri', yes: 'Bəli',
    cvTypeError: 'Yalnız PDF, DOC və ya DOCX fayllarına icazə verilir.',
    cvSizeError: 'CV faylı 5 MB və ya daha kiçik olmalıdır.',
    responsePrivacy: 'Rəylər administratorlarla tələbə adları göstərilmədən paylaşılır.',
    course_web_dev: 'Veb proqramlaşdırma', course_oop: 'Obyekt yönümlü proqramlaşdırma',
    course_databases: 'Verilənlər bazası sistemləri', course_networks: 'Kompüter şəbəkələri',
    course_ai: 'Süni intellekt', course_ui_ux: 'İnterfeys dizaynı',
    fallTerm: 'Payız 2026', rate: 'Qiymətləndir', ratedForTerm: 'Bu semestr qiymətləndirilib',
    chooseSubject: 'Fənni seçin',
    studentGrades: 'Tələbə qiymətləri', studentGradesTitle: 'Tələbə qiymətləri',
    studentGradesIntro: 'Bütün qeydiyyatdan keçmiş tələbələr üçün cari semestrin fənləri, müəllimləri və qiymətləri.',
    grade: 'Qiymət', notGenerated: 'Yaradılmayıb',
    missingGradeNote: 'Qiyməti yaradılmayan tələbələr “Yaradılmayıb” kimi göstərilir. Qiymətlər bu yerli demo üçün təsadüfi nümunə məlumatlarıdır.',
  },
};

function applyLanguage(language) {
  const lang = language === 'az' ? 'az' : 'en';
  localStorage.setItem('portal-language', lang);
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    const translation = translations[lang][element.dataset.i18n];
    if (translation) element.textContent = translation;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
    const translation = translations[lang][element.dataset.i18nPlaceholder];
    if (translation) element.placeholder = translation;
  });
  document.querySelectorAll('.language-picker select').forEach((picker) => {
    picker.value = lang;
  });
  document.dispatchEvent(new CustomEvent('portal-language-change', { detail: { language: lang } }));
}

window.portalT = (key) => translations[localStorage.getItem('portal-language') === 'az' ? 'az' : 'en'][key] || key;
window.portalLanguage = () => localStorage.getItem('portal-language') === 'az' ? 'az' : 'en';
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.language-picker select').forEach((picker) => {
    picker.addEventListener('change', () => applyLanguage(picker.value));
  });
  applyLanguage(window.portalLanguage());
});
