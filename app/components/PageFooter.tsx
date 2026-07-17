type AGBBotFooterProps = {
  footerText: string;
}
function PageFooter({footerText}: AGBBotFooterProps) {
  return (
    <footer className="bg-gray-200 text-black">
      {footerText}
    </footer>
  )
}

export default PageFooter